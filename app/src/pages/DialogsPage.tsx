import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getDialogs } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useAuth } from '@/hooks/use-auth';
import type { DialogSummary } from '@/types';

const POLL_INTERVAL = 5_000;

export default function DialogsPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [dialogs, setDialogs] = useState<DialogSummary[] | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/auth', { replace: true });
      return;
    }
    let cancelled = false;
    const tick = () => {
      getDialogs()
        .then((rows) => !cancelled && setDialogs(rows))
        .catch(() => !cancelled && setDialogs([]));
    };
    tick();
    const timer = setInterval(tick, POLL_INTERVAL);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isAuthenticated, navigate]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Сообщения</h1>

      <div className="mt-6 flex flex-col gap-2">
        {dialogs === null ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))
        ) : dialogs.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-16 text-center">
            <MessageCircle className="h-10 w-10 text-muted-foreground/40" aria-hidden="true" />
            <p className="font-display text-xl font-semibold">Пока нет диалогов</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Откройте объявление и нажмите «Написать продавцу» — диалог появится здесь.
            </p>
            <Button asChild className="mt-2">
              <Link to="/">Смотреть объявления</Link>
            </Button>
          </div>
        ) : (
          dialogs.map((d) => (
            <Link
              key={d.id}
              to={`/dialogs/${d.id}`}
              className="flex items-center gap-3 rounded-2xl border bg-card p-3 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                {d.listing?.imageUrl ? (
                  <img src={d.listing.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center font-display text-lg text-primary/25">
                    {d.listing?.title.charAt(0) ?? '?'}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-semibold">{d.other.name}</p>
                  {d.lastMessage && (
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(d.lastMessage.createdAt)}
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {d.isSeller ? 'Покупатель пишет по вашему объявлению' : d.listing?.title}
                  {d.isSeller && d.listing ? ` · «${d.listing.title}»` : ''}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {d.lastMessage
                    ? `${d.lastMessage.mine ? 'Вы: ' : ''}${d.lastMessage.text}`
                    : 'Нет сообщений'}
                </p>
              </div>
              {d.unread > 0 && (
                <span
                  className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground"
                  aria-label={`Непрочитанных: ${d.unread}`}
                >
                  {d.unread}
                </span>
              )}
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
