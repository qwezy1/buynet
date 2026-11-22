import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, SendHorizonal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  getDialogMessages,
  getDialogs,
  sendDialogMessage,
} from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useAuth } from '@/hooks/use-auth';
import { notifyMessagesChanged } from '@/hooks/use-unread';
import type { ChatMessage, DialogSummary } from '@/types';

const POLL_INTERVAL = 3_000;

export default function DialogPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [dialog, setDialog] = useState<DialogSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/auth', { replace: true });
      return;
    }
    if (!id) return;
    const dialogId = Number(id);
    let cancelled = false;

    const tick = () => {
      getDialogMessages(dialogId)
        .then((rows) => {
          if (cancelled) return;
          setMessages((prev) => {
            // Прокручиваем вниз только при новых сообщениях
            if (prev && rows.length !== prev.length) {
              requestAnimationFrame(() =>
                bottomRef.current?.scrollIntoView({ behavior: 'smooth' }),
              );
            }
            return rows;
          });
          notifyMessagesChanged();
        })
        .catch(() => {});
    };

    getDialogs()
      .then((rows) => !cancelled && setDialog(rows.find((d) => d.id === dialogId) ?? null))
      .catch(() => {});

    tick();
    const timer = setInterval(tick, POLL_INTERVAL);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [id, isAuthenticated, navigate]);

  useEffect(() => {
    if (messages) bottomRef.current?.scrollIntoView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages === null]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || !id) return;
    setSending(true);
    try {
      const message = await sendDialogMessage(Number(id), value);
      setMessages((prev) => (prev ? [...prev, message] : [message]));
      setText('');
      notifyMessagesChanged();
      requestAnimationFrame(() =>
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' }),
      );
    } catch (err: any) {
      toast.error(err.message ?? 'Не удалось отправить сообщение');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col px-4 py-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/dialogs" aria-label="Все диалоги">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
        <div className="min-w-0">
          <h1 className="truncate font-display text-lg font-semibold">
            {dialog ? dialog.other.name : <Skeleton className="inline-block h-5 w-32" />}
          </h1>
          {dialog?.listing && (
            <Link
              to={`/listing/${dialog.listing.id}`}
              className="block truncate text-sm text-primary hover:underline"
            >
              «{dialog.listing.title}»
            </Link>
          )}
        </div>
      </div>

      <div
        className="mt-4 flex min-h-80 flex-col gap-2 overflow-y-auto rounded-2xl border bg-card p-4"
        aria-live="polite"
        aria-label="Сообщения"
      >
        {messages === null ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-10 w-2/3 rounded-2xl" />
            <Skeleton className="h-10 w-1/2 self-end rounded-2xl" />
            <Skeleton className="h-10 w-2/3 rounded-2xl" />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Начните переписку — напишите первое сообщение.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                m.mine
                  ? 'self-end bg-primary text-primary-foreground'
                  : 'self-start bg-secondary'
              }`}
            >
              <p className="whitespace-pre-wrap break-words">{m.text}</p>
              <p
                className={`mt-0.5 text-right text-[10px] ${
                  m.mine ? 'text-primary-foreground/70' : 'text-muted-foreground'
                }`}
              >
                {formatDate(m.createdAt)}
                {m.mine && (m.isRead ? ' · прочитано' : ' · отправлено')}
              </p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="mt-3 flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Сообщение…"
          maxLength={2000}
          aria-label="Текст сообщения"
          className="h-11"
        />
        <Button type="submit" className="h-11" disabled={sending || !text.trim()}>
          <SendHorizonal className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Отправить</span>
        </Button>
      </form>
    </div>
  );
}
