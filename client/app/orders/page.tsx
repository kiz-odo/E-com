'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Package, ChevronRight, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Order, OrderStatus } from '@/app/types';
import { useAuth } from '@/app/context/AuthContext';
import { useLanguage } from '@/app/context/LanguageContext';
import api from '@/app/lib/api';
import { formatPrice } from '@/app/lib/utils';
import { cn } from '@/lib/utils';

const STATUS_BADGE: Record<
    OrderStatus,
    { variant: 'default' | 'secondary' | 'destructive' | 'outline'; className?: string; label: string; labelSi: string }
> = {
    pending: { variant: 'secondary', label: 'Pending', labelSi: 'පොරොත්තුවෙන්' },
    confirmed: { variant: 'default', label: 'Confirmed', labelSi: 'තහවුරු කරන ලදී' },
    processing: { variant: 'outline', label: 'Processing', labelSi: 'සැකසෙමින්' },
    out_for_delivery: {
        variant: 'outline',
        className: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700',
        label: 'Out for Delivery',
        labelSi: 'බෙදාහැරීමට පිටත්ව ගොස් ඇත',
    },
    delivered: {
        variant: 'outline',
        className: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700',
        label: 'Delivered',
        labelSi: 'බෙදා හරින ලදී',
    },
    cancelled: { variant: 'destructive', label: 'Cancelled', labelSi: 'අවලංගු කරන ලදී' },
};

export default function OrdersPage() {
    const { user, loading: authLoading } = useAuth();
    const { t } = useLanguage();
    const router = useRouter();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }
        api.get<Order[]>('/orders/history')
            .then((res) => {
                if (res.data) setOrders(res.data);
            })
            .finally(() => setLoading(false));
    }, [user, authLoading, router]);

    if (authLoading || (!user && loading)) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    return (
        <div className="container max-w-3xl mx-auto px-4 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold">{t('My Orders', 'මගේ ඇණවුම්')}</h1>
                <p className="mt-1 text-muted-foreground">
                    {t('Track and manage your orders', 'ඔබේ ඇණවුම් නිරීක්ෂණය කරන්න')}
                </p>
            </div>

            {orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <Package className="h-16 w-16 text-muted-foreground/40 mb-4" />
                    <h3 className="text-lg font-semibold mb-1">
                        {t('No orders yet', 'ඇණවුම් නැත')}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6">
                        {t(
                            'Your order history will appear here once you place an order.',
                            'ඔබ ඇණවුමක් කළ පසු ඔබේ ඇණවුම් ඉතිහාසය මෙහි දිස් වේ.'
                        )}
                    </p>
                    <Button asChild>
                        <Link href="/products">{t('Start Shopping', 'සාප්පු සවාරි ආරම්භ කරන්න')}</Link>
                    </Button>
                </div>
            ) : (
                <div className="flex flex-col gap-4 pb-16">
                    {orders.map((order) => {
                        const statusInfo = STATUS_BADGE[order.status];
                        return (
                            <Link href={`/orders/${order.id}`} key={order.id} className="block">
                                <Card className="transition-all hover:shadow-md cursor-pointer py-0">
                                    <CardContent className="flex items-center justify-between gap-4 p-5">
                                        <div className="flex items-center gap-4 min-w-0">
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                                                <Package className="h-5 w-5 text-primary" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <p className="font-semibold">
                                                        {t('Order', 'ඇණවුම')} #{order.id.slice(-6)}
                                                    </p>
                                                    <Badge
                                                        variant={statusInfo.variant}
                                                        className={cn(statusInfo.className)}
                                                    >
                                                        {t(statusInfo.label, statusInfo.labelSi)}
                                                    </Badge>
                                                </div>
                                                <p className="text-sm text-muted-foreground mt-0.5">
                                                    {order.items.length} {t('items', 'අයිතම')} &middot;{' '}
                                                    {new Date(order.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="font-bold">{formatPrice(order.totalAmount)}</span>
                                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
