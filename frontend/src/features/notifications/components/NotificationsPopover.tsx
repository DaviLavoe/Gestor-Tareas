import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Inbox } from 'lucide-react';
import { getSocket } from '../../../shared/api/socketClient';
import { toast } from '../../../shared/hooks/toast.store';
import { cn } from '../../../shared/utils/cn';
import { formatRelativeOrAbsolute } from '../../../shared/utils/date.utils';
import { notificationService } from '../services/notification.service';
import type { NotificationItem } from '../types/notification.types';

interface NotificationsPopoverProps {
  onSelectNotification: (item: NotificationItem) => void;
}

export function NotificationsPopover({ onSelectNotification }: NotificationsPopoverProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await notificationService.list();
      setItems(data.items);
      setUnreadCount(data.unreadCount);
    } catch {
      // Non-blocking bell indicator
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleNew = (notification: NotificationItem) => {
      setItems((prev) => [notification, ...prev.filter((n) => n.id !== notification.id)].slice(0, 30));
      setUnreadCount((c) => c + 1);
      toast.info(notification.title);
    };

    socket.on('notification:new', handleNew);
    return () => {
      socket.off('notification:new', handleNew);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleMarkRead = async (item: NotificationItem) => {
    if (!item.read) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await notificationService.markRead(item.id);
      } catch {
        // Ignore rollback for read toggle
      }
    }
    setOpen(false);
    onSelectNotification(item);
  };

  const handleMarkAll = async () => {
    if (unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    try {
      await notificationService.markAllRead();
    } catch {
      void loadNotifications();
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        aria-label={`Notificaciones${unreadCount > 0 ? ` (${unreadCount} sin leer)` : ''}`}
        title="Notificaciones"
        className="relative h-8 w-8 rounded-lg border border-[#E6E4DF] bg-white hover:bg-[#F0EFEA] text-[#52514C] hover:text-[#161614] flex items-center justify-center transition-colors cursor-pointer shrink-0"
      >
        <Bell className="h-3.5 w-3.5" />
        {unreadCount > 0 ? (
          <span
            data-testid="notifications-badge"
            className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#DC2626] text-white text-[9px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Centro de notificaciones"
          className="absolute right-0 top-10 z-50 w-[min(92vw,340px)] rounded-2xl bg-white border border-[#E6E4DF] shadow-2xl overflow-hidden animate-pop-in origin-top-right"
        >
          <div className="px-4 py-3 border-b border-[#E6E4DF] flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-[#161614]">
              Notificaciones {unreadCount > 0 ? `(${unreadCount})` : ''}
            </h3>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => void handleMarkAll()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Marcar todas
              </button>
            ) : null}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F0EC]">
            {loading && items.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#64635E]">Cargando…</p>
            ) : items.length === 0 ? (
              <div className="p-7 text-center space-y-1.5">
                <Inbox className="h-5 w-5 text-[#9A9891] mx-auto" />
                <p className="text-xs font-medium text-[#161614]">Todo al día</p>
                <p className="text-[11px] text-[#64635E]">
                  Te avisaremos cuando te asignen tareas o te mencionen.
                </p>
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleMarkRead(item)}
                  className={cn(
                    'w-full text-left px-4 py-3 hover:bg-[#F7F6F3] transition-colors flex items-start gap-2.5 cursor-pointer',
                    !item.read && 'bg-[#0F766E]/5'
                  )}
                >
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full mt-1.5 shrink-0',
                      item.read ? 'bg-transparent' : 'bg-[#0F766E]'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#161614] leading-snug">{item.title}</p>
                    <p className="text-[11px] text-[#64635E] mt-0.5 line-clamp-2">{item.message}</p>
                    <p className="text-[10px] text-[#9A9891] mt-1">
                      {formatRelativeOrAbsolute(item.createdAt)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
