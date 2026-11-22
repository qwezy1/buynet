import { useEffect, useState } from 'react';
import { getToken, getUnreadMessages } from '@/lib/api';

const POLL_INTERVAL = 15_000;

/**
 * Число непрочитанных сообщений для бейджа в шапке.
 * Опрашивает API, пока пользователь авторизован.
 */
export function useUnreadMessages(): number {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;

    const tick = () => {
      if (!getToken()) {
        setUnread(0);
        return;
      }
      getUnreadMessages()
        .then((r) => setUnread(r.unread))
        .catch(() => {});
    };

    const start = () => {
      tick();
      if (timer) clearInterval(timer);
      timer = setInterval(tick, POLL_INTERVAL);
    };

    start();
    window.addEventListener('buynet-auth', start);
    window.addEventListener('buynet-msg', tick);
    return () => {
      if (timer) clearInterval(timer);
      window.removeEventListener('buynet-auth', start);
      window.removeEventListener('buynet-msg', tick);
    };
  }, []);

  return unread;
}

/** Попросить подписчиков (шапку) пересчитать непрочитанные. */
export function notifyMessagesChanged() {
  window.dispatchEvent(new Event('buynet-msg'));
}
