# Облачное хранилище юридических документов

Веб-приложение для хранения, сортировки, загрузки и скачивания юридических документов с ролевым доступом.

## Стек

- **Backend:** Python 3.12, FastAPI, SQLAlchemy, PostgreSQL
- **Frontend:** React 18, Vite (без TypeScript)
- **Инфраструктура:** Docker Compose

## Роли

| Роль | Возможности |
|------|-------------|
| **Супер-админ** | Полный доступ: пользователи, разделы, файлы, настройка прав, журнал |
| **Просмотр** | Просмотр и скачивание (при наличии прав на раздел/файл) |
| **Загрузка** | Загрузка и скачивание (при наличии прав на раздел/файл) |

## Быстрый старт (разработка)

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8002/api

> **Простой локальный режим** — только `docker compose up`, без `-f docker-compose.prod.yml`.
> HTTPS-режим (`prod.yml`) требует сертификаты в `deploy/ssl/` и настройку `.env`.

### Учётные данные по умолчанию (только dev)

- Логин: `admin`
- Пароль: `Admin123!`

### 502 Bad Gateway / логин не работает

1. `docker compose logs backend` — backend должен быть в статусе `Up`, не `Restarting`
2. При `docker-compose.prod.yml` + `APP_ENV=production` нужны уникальные секреты (`./scripts/generate-secrets.sh`)
3. Пароль БД в `.env` должен совпадать с volume — иначе `docker compose down -v` и пересоздать
4. Для `https://localhost` добавьте его в `CORS_ORIGINS`

### «Соединение не защищено»

Self-signed сертификат на `https://localhost` — браузер предупреждает, это нормально для локального теста. Для простой разработки используйте http://localhost:5173.

## Production-развёртывание

### 1. Сгенерируйте секреты

```bash
./scripts/generate-secrets.sh
```

Скопируйте вывод в `.env` и задайте:

```env
APP_ENV=production
SECRET_KEY=<сгенерированный ключ>
POSTGRES_PASSWORD=<сгенерированный пароль>
SUPERADMIN_PASSWORD=<сгенерированный пароль>
COOKIE_SECURE=true
CORS_ORIGINS=https://ваш-домен.ru
```

### 2. SSL-сертификаты

Для теста (self-signed):

```bash
./scripts/generate-dev-certs.sh ваш-домен.ru
```

Для production — Let's Encrypt (certbot) и положите сертификаты в `deploy/ssl/`:
- `fullchain.pem`
- `privkey.pem`

### 3. Запуск

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

Приложение будет доступно на портах **80** (редирект на HTTPS) и **443**.

Backend и PostgreSQL **не публикуются** наружу — только через nginx.

### 4. Резервное копирование

Автоматически (в prod-compose): ежедневно в 03:00 UTC в volume `backups_data`.

Вручную:

```bash
./scripts/backup.sh
```

---

## SECRET_KEY — что это и зачем

`SECRET_KEY` — **секретный ключ для криптографической подписи JWT-токенов**.

Когда пользователь входит в систему, backend создаёт два токена:
- **access token** (короткоживущий, 30 мин) — для доступа к API
- **refresh token** (7 дней) — для обновления access token

Оба токена подписываются алгоритмом **HS256** с использованием `SECRET_KEY`. При каждом запросе backend:
1. Берёт токен из HttpOnly-cookie
2. Проверяет подпись с помощью `SECRET_KEY`
3. Если подпись неверна или токен подделан — доступ запрещён

### Почему это критично

Если злоумышленник узнает `SECRET_KEY`, он может **сам создавать валидные токены** для любого пользователя, включая супер-админа. Поэтому:

- **Никогда** не коммитьте реальный `SECRET_KEY` в git
- Используйте **уникальный случайный** ключ длиной ≥ 32 символов
- При компрометации — **немедленно смените** ключ (все пользователи будут разлогинены)

### Как сгенерировать

```bash
openssl rand -hex 32
# Пример: a3f8c2e1b9d0476f8a1c3e5b7d9f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8
```

Добавьте в `.env`:

```env
SECRET_KEY=a3f8c2e1b9d0476f8a1c3e5b7d9f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8
```

При `APP_ENV=production` backend **не запустится**, если `SECRET_KEY` остался дефолтным.

---

## Безопасность

| Мера | Описание |
|------|----------|
| **Пароли** | bcrypt-хеш |
| **Сессии** | JWT в **HttpOnly cookies** (недоступны JavaScript → защита от XSS) |
| **Отзыв токенов** | Refresh-токены в БД; ротация при refresh; отзыв всех при logout |
| **Rate limiting** | Логин 10/мин, refresh 20/мин, upload 30/час, download/preview 60/мин |
| **RBAC** | Роли + гранулярные права на папки/файлы |
| **Валидация файлов** | Белый список расширений + проверка содержимого (magic bytes) |
| **HTTPS** | nginx с TLS, HSTS, security headers (prod) |
| **Проверка при старте** | В production — валидация SECRET_KEY, паролей, COOKIE_SECURE |
| **Аудит** | Журнал входов, просмотров, скачиваний, загрузок |
| **CORS** | Явный список origins |

### Ограничения

- Access-токен живёт до 30 мин после logout (короткое окно; refresh отзывается сразу)
- Для полной инвалидации access-токенов нужен blacklist (не реализован — избыточно для данного масштаба)

---

## Архитектура

```
backend/app/
├── core/           # Безопасность, JWT, cookies, rate limit
├── models/         # SQLAlchemy-модели
├── schemas/        # Pydantic-схемы валидации
├── services/       # Бизнес-логика
└── routers/        # HTTP-эндпоинты

frontend/src/
├── api/            # HTTP-клиент (credentials: include)
├── components/     # UI-компоненты
├── context/        # React Context (авторизация)
└── pages/          # Страницы приложения

deploy/ssl/         # TLS-сертификаты (не в git)
scripts/            # generate-secrets, backup, dev-certs
```

## Просмотр документов

- PDF, изображения и текст — напрямую в браузере
- Office-форматы конвертируются в PDF через LibreOffice (только превью)
- Скачивание всегда отдаёт оригинал

## Модель доступа

- **По умолчанию** — все авторизованные видят всё (в рамках роли)
- **Ограничение** «запретить всем, кроме…» — allowlist на папку/файл
- Супер-админ всегда имеет полный доступ

## Разработка без Docker

### Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8002
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
