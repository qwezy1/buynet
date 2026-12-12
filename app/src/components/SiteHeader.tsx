import { Link, useLocation, useNavigate } from 'react-router';
import { Heart, LogOut, MessageCircle, Plus, Shield, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { useFavorites } from '@/hooks/use-favorites';
import { useUnreadMessages } from '@/hooks/use-unread';

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="BuyNet — на главную">
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
        <rect x="1.5" y="1.5" width="31" height="31" rx="9" fill="#186552" />
        <path
          d="M11 23.5V10.5h4.6c2.2 0 3.8 1.2 3.8 3.2 0 1.4-.8 2.4-2.1 2.8 1.7.4 2.7 1.6 2.7 3.2 0 2.2-1.7 3.8-4.1 3.8H11Zm2.4-7.6h1.9c1.1 0 1.8-.7 1.8-1.7s-.7-1.6-1.8-1.6h-1.9v3.3Zm0 5.5h2.2c1.2 0 1.9-.7 1.9-1.8 0-1-.7-1.8-1.9-1.8h-2.2v3.6Z"
          fill="#faf8f2"
        />
        <circle cx="24.5" cy="22" r="2.6" fill="#8fd0bd" />
      </svg>
      <span className="font-display text-lg tracking-tight transition-colors group-hover:text-primary">
        BuyNet
      </span>
    </Link>
  );
}

interface HeaderLinkProps {
  to: string;
  label: string;
  icon?: typeof Heart;
  badge?: number;
  badgeTone?: 'primary' | 'destructive';
  className?: string;
}

function HeaderLink({ to, label, icon: Icon, badge = 0, badgeTone = 'primary', className }: HeaderLinkProps) {
  const { pathname } = useLocation();
  const active = pathname === to || (to !== '/' && pathname.startsWith(to));

  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'link-draw relative flex items-center gap-1.5 px-2 py-2 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
        className,
      )}
    >
      {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
      {active && (
        <span
          aria-hidden="true"
          className="absolute inset-x-2 -bottom-[13px] h-0.5 rounded-full bg-primary"
        />
      )}
      {badge > 0 && (
        <span
          className={cn(
            'flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium',
            badgeTone === 'primary'
              ? 'bg-primary text-primary-foreground'
              : 'bg-destructive text-destructive-foreground',
          )}
          aria-label={`Новых: ${badge}`}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}

export function SiteHeader() {
  const { user, isAuthenticated, logout } = useAuth();
  const { ids: favorites } = useFavorites();
  const unread = useUnreadMessages();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="wrap-page flex h-14 items-center justify-between gap-4">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Основная навигация">
          <HeaderLink to="/favorites" label="Избранное" icon={Heart} badge={favorites.length} />
          {isAuthenticated ? (
            <>
              <HeaderLink
                to="/dialogs"
                label="Сообщения"
                icon={MessageCircle}
                badge={unread}
                badgeTone="destructive"
              />
              <HeaderLink to="/my" label="Мои объявления" className="hidden md:flex" />
              {user?.role === 'admin' && (
                <HeaderLink to="/admin" label="Админка" icon={Shield} className="hidden lg:flex" />
              )}
              <HeaderLink
                to="/profile"
                label={user?.name ?? 'Профиль'}
                icon={UserIcon}
                className="hidden md:flex"
              />
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                aria-label="Выйти из аккаунта"
                className="flex cursor-pointer items-center gap-1.5 px-2 py-2 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Выйти</span>
              </button>
            </>
          ) : (
            <HeaderLink to="/auth" label="Войти" />
          )}
          <Button size="sm" asChild className="ml-1 rounded-full px-4">
            <Link to="/create">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Разместить объявление</span>
              <span className="sm:hidden">Создать</span>
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
