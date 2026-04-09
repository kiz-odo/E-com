'use client';

import React from 'react';
import { useNotifications } from '@/app/context/NotificationContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { Bell, Package, Tag, Truck, Info, Trash2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import api from '@/app/lib/api';

export default function NotificationsPage() {
  const { notifications, markAsRead, markAllRead } = useNotifications();
  const { t } = useLanguage();

  const getIcon = (type: string) => {
    switch (type) {
      case 'order_update': return <Package className="w-5 h-5 text-blue-500" />;
      case 'promotion': return <Tag className="w-5 h-5 text-green-500" />;
      case 'delivery': return <Truck className="w-5 h-5 text-orange-500" />;
      case 'system': return <Info className="w-5 h-5 text-gray-500" />;
      default: return <Bell className="w-5 h-5 text-primary" />;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.fetchWithAuth(`/notifications/${id}`, { method: 'DELETE' });
      window.location.reload();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Bell className="w-8 h-8" />
          Notifications
        </h1>
        {notifications.length > 0 && (
          <Button variant="outline" onClick={markAllRead}>
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Mark all as read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-20 bg-muted/20 rounded-lg border border-dashed">
          <Bell className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
          <h2 className="text-xl font-medium text-muted-foreground">No notifications yet.</h2>
          <p className="text-sm text-muted-foreground mt-2">We&apos;ll let you know when there&apos;s an update.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((n) => (
            <div 
              key={n.id} 
              className={`p-4 border rounded-lg flex gap-4 transition-colors ${!n.isRead ? 'bg-primary/5 border-primary/20' : 'bg-card'}`}
            >
              <div className="shrink-0 mt-1">{getIcon(n.type)}</div>
              <div className="flex-1 cursor-pointer" onClick={() => !n.isRead && markAsRead(n.id)}>
                <h3 className={`font-medium ${!n.isRead ? 'text-foreground font-bold' : 'text-foreground/80'}`}>{n.title}</h3>
                <p className={`text-sm mt-1 ${!n.isRead ? 'text-foreground/90' : 'text-muted-foreground'}`}>{n.message}</p>
                <p className="text-xs text-muted-foreground mt-2 whitespace-nowrap">
                  {new Date(n.createdAt).toLocaleDateString()} at {new Date(n.createdAt).toLocaleTimeString()}
                </p>
              </div>
              <button onClick={() => handleDelete(n.id)} className="shrink-0 text-muted-foreground hover:text-destructive flex items-center justify-center p-2 rounded-full hover:bg-destructive/10 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
