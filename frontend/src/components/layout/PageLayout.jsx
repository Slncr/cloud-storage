import Header from './Header';
import './PageLayout.css';

export default function PageLayout({ children }) {
  return (
    <div className="page-layout">
      <Header />
      <main className="page-layout__content">{children}</main>
    </div>
  );
}
