'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '@/app/lib/api';
import { buildSseUrl } from '@/app/lib/api-url';
import { connectAuthenticatedSse } from '@/app/lib/sse-auth';
import { Notification } from '@/app/types';
import { useAuth } from './AuthContext';

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType>({} as NotificationContextType);

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  async function loadNotifications() {
    try {
      const res = await api.notifications.getAll();
      if (res.data && Array.isArray(res.data)) {
        setNotifications(res.data);
      } else if (res.data && Array.isArray((res.data as Record<string, unknown>).notifications)) {
        setNotifications((res.data as Record<string, unknown>).notifications as Notification[]);
      }
    } catch (error) {
      console.error('Failed to load notifications', error);
    }
  }

  function setupSSE() {
    const ac = new AbortController();
    const streamUrl = buildSseUrl('/events/stream');

    const { close } = connectAuthenticatedSse(
      streamUrl,
      {
        onData: (raw) => {
          try {
            const data = JSON.parse(raw) as { type?: string; payload?: Notification };
            if (data.type === 'notification' && data.payload) {
              const payload = data.payload;
              setNotifications((prev) => [payload, ...prev]);
            }
          } catch {
            // ignore malformed chunks / heartbeats
          }
        },
      },
      () => api.getToken(),
      ac.signal,
    );

    return () => {
      close();
      ac.abort();
    };
  }

  useEffect(() => {
    if (user) {
      loadNotifications();
      const cleanup = setupSSE();
      return cleanup;
    } else {
      setNotifications([]);
    }
  }, [user]);

  const markAsRead = async (id: string) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
    try {
      await api.notifications.markRead(id);
    } catch (error) {
      console.error('Failed to mark read', error);
    }
  };

  const markAllRead = async () => {
    setNotifications(notifications.map(n => ({ ...n, isRead: true })));
    try {
      await api.notifications.markAllRead();
    } catch (error) {
      console.error('Failed to mark all read', error);
    }
  };

  const unreadCount = Array.isArray(notifications) ? notifications.filter(n => !n.isRead).length : 0;

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, markAllRead }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
