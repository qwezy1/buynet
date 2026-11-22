import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight, Eye, Plus, SquarePen, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { deleteListing, getMyListings, setListingActive } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { formatPrice } from '@/lib/format';
import type { SearchResult } from '@/types';

const PAGE_SIZE = 10;

export default function MyListingsPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = (p = page) => {
    getMyListings(p, PAGE_SIZE)
      .then(setResult)
      .catch((err) => setError(err.message ?? 'Не удалось загрузить'));
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/auth', { replace: true });
      return;
    }
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, page]);

  const onDelete = async (id: number) => {
    try {
      await deleteListing(id);
      toast.success('Объявление удалено');
      // Если удалили последний элемент на странице — шагаем назад
      if (result && result.items.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err: any) {
      toast.error(err.message ?? 'Не удалось удалить');
    }
  };

  const onToggleActive = async (id: number, isActive: boolean) => {
    try {
      await setListingActive(id, isActive);
      setResult((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((l) => (l.id === id ? { ...l, isActive } : l)),
            }
          : prev,
      );
      toast.success(
        isActive ? 'Объявление снова в поиске' : 'Объявление снято с публикации',
      );
    } catch (err: any) {
      toast.error(err.message ?? 'Не удалось изменить статус');
    }
  };

  const items = result?.items ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Мои объявления</h1>
        <Button asChild>
          <Link to="/create">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Разместить ещё
          </Link>
        </Button>
      </div>

      <div className="mt-6">
        {items === null && !error ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border bg-card py-16 text-center">
            <p className="font-semibold">{error}</p>
            <Button variant="secondary" className="mt-3" onClick={() => load()}>
              Повторить
            </Button>
          </div>
        ) : !items || items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-16 text-center">
            <p className="font-display text-xl font-semibold">Пока пусто</p>
            <p className="text-sm text-muted-foreground">
              Разместите первое объявление — это займёт минуту.
            </p>
            <Button asChild className="mt-2">
              <Link to="/create">Создать объявление</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              {items.map((listing) => (
                <div
                  key={listing.id}
                  className={`flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center ${
                    listing.isActive ? '' : 'opacity-70'
                  }`}
                >
                  <Link
                    to={`/listing/${listing.id}`}
                    className="flex flex-1 items-center gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
                  >
                    <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {listing.imageUrl ? (
                        <img
                          src={listing.imageUrl}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center font-display text-xl text-primary/25">
                          {listing.title.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-semibold">{listing.title}</p>
                        {!listing.isActive && (
                          <Badge variant="secondary" className="shrink-0">
                            Неактивно
                          </Badge>
                        )}
                      </div>
                      <p className="price-text text-primary">{formatPrice(listing.price)}</p>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Eye className="h-3 w-3" aria-hidden="true" />
                        {listing.views} просмотров
                      </p>
                    </div>
                  </Link>
                  <div className="flex items-center gap-2">
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                      <Switch
                        checked={listing.isActive}
                        onCheckedChange={(v) => onToggleActive(listing.id, v)}
                        aria-label={`Активность «${listing.title}»`}
                      />
                      {listing.isActive ? 'В поиске' : 'Снято'}
                    </label>
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={`/edit/${listing.id}`} aria-label={`Изменить «${listing.title}»`}>
                        <SquarePen className="h-4 w-4" aria-hidden="true" />
                        <span className="sm:hidden">Изменить</span>
                      </Link>
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" aria-label={`Удалить «${listing.title}»`}>
                          <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                          <span className="sm:hidden">Удалить</span>
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Удалить объявление?</AlertDialogTitle>
                          <AlertDialogDescription>
                            «{listing.title}» будет удалено безвозвратно.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Отмена</AlertDialogCancel>
                          <AlertDialogAction onClick={() => onDelete(listing.id)}>
                            Удалить
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>

            {result && result.pages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Пагинация">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={result.page <= 1}
                  onClick={() => setPage(result.page - 1)}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Назад
                </Button>
                <span className="text-sm text-muted-foreground">
                  {result.page} / {result.pages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={result.page >= result.pages}
                  onClick={() => setPage(result.page + 1)}
                >
                  Вперёд
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
