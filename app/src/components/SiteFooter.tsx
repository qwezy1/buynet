import { Link } from 'react-router';
import { Logo } from '@/components/SiteHeader';

const LISTING_LINKS = [
  { to: '/', label: 'Все объявления' },
  { to: '/?sort=price_asc', label: 'Сначала дешевле' },
  { to: '/?hasPhoto=true', label: 'Только с фото' },
  { to: '/favorites', label: 'Избранное' },
];

const ACCOUNT_LINKS = [
  { to: '/create', label: 'Разместить объявление' },
  { to: '/my', label: 'Мои объявления' },
  { to: '/dialogs', label: 'Сообщения' },
  { to: '/profile', label: 'Профиль' },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t">
      <div className="wrap-page py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-3 lg:col-span-2">
            <Logo />
            <p className="max-w-xs text-sm text-muted-foreground">
              Доска объявлений для людей рядом с вами: публикуйте, находите и
              договаривайтесь напрямую.
            </p>
          </div>
          <nav aria-label="Объявления">
            <h3 className="text-sm font-medium text-muted-foreground">Объявления</h3>
            <ul className="mt-3 flex flex-col gap-2">
              {LISTING_LINKS.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    className="link-draw w-fit text-[15px] font-medium transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Аккаунт">
            <h3 className="text-sm font-medium text-muted-foreground">Аккаунт</h3>
            <ul className="mt-3 flex flex-col gap-2">
              {ACCOUNT_LINKS.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    className="link-draw w-fit text-[15px] font-medium transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t pt-5 text-sm text-muted-foreground sm:flex-row sm:items-center">
          <span>© 2026 BuyNet · курсовой проект</span>
          <span>NestJS · PostgreSQL · React · Docker</span>
        </div>
      </div>
    </footer>
  );
}
