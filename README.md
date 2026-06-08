# Облачное хранилище юридических документов

Веб-приложение для хранения, сортировки, загрузки и скачивания юридических документов с ролевым доступом.

## Стек

- **Backend:** Python 3.12, FastAPI, SQLAlchemy, PostgreSQL
- **Frontend:** React 18, Vite (без TypeScript)
- **Инфраструктура:** Docker Compose

## Роли

| Роль | Возможности |
|------|-------------|
| **Супер-админ** | Полный доступ: пользователи, разделы, файлы, настройка прав |
| **Просмотр** | Просмотр и скачивание (при наличии прав на раздел/файл) |
| **Загрузка** | Загрузка и скачивание (при наличии прав на раздел/файл) |

## Быстрый старт

```bash
cp .env.example .env
# Измените SECRET_KEY и пароли в .env

docker compose up --build
```

Приложение будет доступно:
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000/api
- Swagger: http://localhost:8000/docs

### Ошибка подключения к БД после смены `.env`

Если в логах `role "cloudstorage" does not exist` или `password authentication failed` — volume PostgreSQL был создан со старыми параметрами. Сбросьте данные и пересоздайте:

```bash
docker compose down -v
docker compose up --build
```

### Учётные данные по умолчанию

- Логин: `admin`
- Пароль: `Admin123!`

> Обязательно смените пароль и `SECRET_KEY` в production.

## Архитектура

```
backend/app/
├── core/           # Безопасность, JWT, проверка прав
├── models/         # SQLAlchemy-модели
├── schemas/        # Pydantic-схемы валидации
├── services/       # Бизнес-логика
└── routers/        # HTTP-эндпоинты

frontend/src/
├── api/            # HTTP-клиент и API-модули
├── components/     # UI-компоненты (auth, files, folders, admin)
├── context/        # React Context (авторизация)
├── hooks/          # Переиспользуемые хуки
└── pages/          # Страницы приложения
```

## Просмотр документов

- PDF, изображения и текст открываются напрямую в браузере
- DOC, DOCX, XLS, XLSX, RTF, ODT, ODS конвертируются в PDF через LibreOffice **только для просмотра**
- Скачивание всегда отдаёт **оригинальный файл**
- Результаты конвертации кешируются в volume `preview_cache`

## Модель доступа

- **По умолчанию** все авторизованные пользователи видят все разделы и файлы (в рамках своей роли)
- **Ограничение** «запретить всем, кроме…» — супер-админ отмечает пользователей, которым разрешён доступ
- Супер-админ всегда имеет полный доступ

## Безопасность

- Пароли хешируются через bcrypt
- JWT access + refresh токены
- Rate limiting на эндпоинты авторизации
- RBAC с гранулярными правами на разделы и файлы
- Валидация типов и размера загружаемых файлов
- Санитизация имён файлов
- CORS с явным списком origins

## Разработка без Docker

### Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
