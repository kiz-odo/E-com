'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, Check, Loader2, MapPin, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Order, OrderStatus, OrderTracking } from '@/app/types';

const LiveTrackingMap = dynamic(
    () => import('@/components/live-tracking-map').then((m) => m.LiveTrackingMap),
    { ssr: false, loading: () => <div className="h-[320px] w-full animate-pulse rounded-lg bg-muted" /> }
);
import { useLanguage } from '@/app/context/LanguageContext';
import api from '@/app/lib/api';
import { formatPrice, getProductEmoji } from '@/app/lib/utils';
import { cn } from '@/lib/utils';

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered'];

const STATUS_LABELS: Record<OrderStatus, { en: string; si: string }> = {
    pending: { en: 'Pending', si: 'පොරොත්තුවෙන්' },
    confirmed: { en: 'Confirmed', si: 'තහවුරු කරන ලදී' },
    processing: { en: 'Processing', si: 'සැකසෙමින්' },
    out_for_delivery: { en: 'Out for Delivery', si: 'බෙදාහැරීමට පිටත්ව ගොස් ඇත' },
    delivered: { en: 'Delivered', si: 'බෙදා හරින ලදී' },
    cancelled: { en: 'Cancelled', si: 'අවලංගු කරන ලදී' },
};

function getStatusBadgeProps(status: OrderStatus): {
    variant: 'default' | 'secondary' | 'destructive' | 'outline';
    className?: string;
} {
    switch (status) {
        case 'pending':
            return { variant: 'secondary' };
        case 'confirmed':
            return { variant: 'default' };
        case 'processing':
            return { variant: 'outline' };
        case 'out_for_delivery':
            return {
                variant: 'outline',
                className: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700',
            };
        case 'delivered':
            return {
                variant: 'outline',
                className: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700',
            };
        case 'cancelled':
            return { variant: 'destructive' };
        default:
            return { variant: 'outline' };
    }
}

export default function OrderDetailPage() {
    const { t } = useLanguage();
    const params = useParams();
    const id = params.id as string;
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [tracking, setTracking] = useState<OrderTracking | null>(null);

    useEffect(() => {
        api.get<Order>(`/orders/${id}`)
            .then((res) => {
                if (res.data) setOrder(res.data);
            })
            .finally(() => setLoading(false));

        // Connect to SSE for real-time order updates
        const token = api.getToken();
        if (!token) return;

        const eventSource = new EventSource(`/api/events/stream?token=${token}`);

        eventSource.addEventListener('order:updated', (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.orderId === id && data.status) {
                    setOrder(prev => prev ? { ...prev, status: data.status } : null);
                }
            } catch (err) {
                console.error('Failed to parse SSE data', err);
            }
        });

        eventSource.onerror = (err) => {
            console.error('SSE Error', err);
            // EventSource auto-reconnects by default
        };

        return () => {
            eventSource.close();
        };
    }, [id]);

    // Poll live tracking while the order is out for delivery.
    useEffect(() => {
        if (!id || order?.status !== 'out_for_delivery') {
            setTracking(null);
            return;
        }

        let active = true;
        const fetchTracking = async () => {
            const res = await api.orders.getTracking(id);
            if (active && res?.data) setTracking(res.data as OrderTracking);
        };

        fetchTracking();
        const interval = setInterval(fetchTracking, 15000); // refresh every 15s
        return () => {
            active = false;
            clearInterval(interval);
        };
    }, [id, order?.status]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!order) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
                <h3 className="text-lg font-semibold mb-2">{t('Order not found', 'ඇණවුම හමු නොවීය')}</h3>
                <Button variant="outline" asChild>
                    <Link href="/orders">{t('Back to Orders', 'ඇණවුම් වෙත ආපසු')}</Link>
                </Button>
            </div>
        );
    }

    const currentIndex = STATUSES.indexOf(order.status);
    const isCancelled = order.status === 'cancelled';
    const badgeProps = getStatusBadgeProps(order.status);

    return (
        <div className="container max-w-3xl mx-auto px-4 py-8 pb-16">
            {/* Back button */}
            <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
                <Link href="/orders">
                    <ArrowLeft className="h-4 w-4 mr-1" />
                    {t('Back to Orders', 'ඇණවුම් වෙත ආපසු')}
                </Link>
            </Button>

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8">
                <div>
                    <h1 className="text-2xl font-bold">
                        {t('Order', 'ඇණවුම')} #{order.id.slice(-6)}
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        {t('Placed on', 'ඇණවුම් කළ දිනය')}{' '}
                        {new Date(order.createdAt).toLocaleString()}
                    </p>
                </div>
                <Badge variant={badgeProps.variant} className={cn('w-fit text-sm px-3 py-1', badgeProps.className)}>
                    {t(STATUS_LABELS[order.status].en, STATUS_LABELS[order.status].si)}
                </Badge>
            </div>

            {/* Status Tracker */}
            {!isCancelled && (
                <Card className="mb-6">
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            {STATUSES.map((status, i) => {
                                const isCompleted = i < currentIndex;
                                const isCurrent = i === currentIndex;
                                const label = STATUS_LABELS[status];

                                return (
                                    <div key={status} className="flex flex-col items-center flex-1 relative">
                                        {/* Connector line */}
                                        {i > 0 && (
                                            <div
                                                className={cn(
                                                    'absolute top-4 right-1/2 w-full h-0.5 -translate-y-1/2',
                                                    isCompleted || isCurrent ? 'bg-green-500' : 'bg-muted'
                                                )}
                                                style={{ zIndex: 0 }}
                                            />
                                        )}
                                        {/* Step circle */}
                                        <div
                                            className={cn(
                                                'relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all',
                                                isCompleted && 'bg-green-500 border-green-500 text-white',
                                                isCurrent && 'border-green-500 bg-background text-green-600 animate-pulse',
                                                !isCompleted && !isCurrent && 'border-muted bg-muted/50 text-muted-foreground'
                                            )}
                                        >
                                            {isCompleted ? <Check className="h-4 w-4" /> : i + 1}
                                        </div>
                                        <span
                                            className={cn(
                                                'mt-2 text-[10px] sm:text-xs text-center leading-tight',
                                                isCompleted || isCurrent ? 'text-foreground font-medium' : 'text-muted-foreground'
                                            )}
                                        >
                                            {t(label.en, label.si)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Live delivery tracking */}
            {order.status === 'out_for_delivery' && (
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <MapPin className="h-5 w-5 text-green-600" />
                            {t('Live Tracking', 'සජීවී ලුහුබැඳීම')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {tracking?.driverLocation ? (
                            <>
                                <LiveTrackingMap
                                    driver={tracking.driverLocation}
                                    destination={tracking.destination}
                                />
                                <p className="mt-3 text-xs text-muted-foreground">
                                    {t('Driver location updated at', 'රියදුරුගේ ස්ථානය යාවත්කාලීන කළේ')}{' '}
                                    {new Date(tracking.driverLocation.updatedAt).toLocaleTimeString()}
                                </p>
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {t(
                                    'Your driver is on the way. Live location will appear here shortly.',
                                    'ඔබේ රියදුරු පැමිණෙමින් සිටී. සජීවී ස්ථානය ඉක්මනින් මෙහි දිස්වනු ඇත.'
                                )}
                            </p>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* Cancelled banner */}
            {isCancelled && (
                <Card className="mb-6 border-destructive/50 bg-destructive/5">
                    <CardContent className="flex items-center gap-3 pt-6">
                        <XCircle className="h-5 w-5 text-destructive shrink-0" />
                        <p className="font-semibold text-destructive">
                            {t('This order has been cancelled', 'මෙම ඇණවුම අවලංගු කර ඇත')}
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Items */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>{t('Items', 'අයිතම')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-0">
                    {order.items.map((item, i) => (
                        <div key={i}>
                            <div className="flex items-center gap-4 py-3">
                                <span className="text-2xl shrink-0">{getProductEmoji(item.productId)}</span>
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium truncate">{item.productName_en}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {item.weight} x {item.quantity}
                                    </p>
                                </div>
                                <span className="font-semibold shrink-0">{formatPrice(item.totalPrice)}</span>
                            </div>
                            {i < order.items.length - 1 && <Separator />}
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* Order Summary */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>{t('Order Summary', 'ඇණවුම් සාරාංශය')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">{t('Subtotal', 'උප එකතුව')}</span>
                        <span>{formatPrice(order.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">{t('Delivery Fee', 'බෙදාහැරීම් ගාස්තුව')}</span>
                        <span>{formatPrice(order.deliveryFee)}</span>
                    </div>
                    {order.discount > 0 && (
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">{t('Discount', 'වට්ටම')}</span>
                            <span className="text-green-600">-{formatPrice(order.discount)}</span>
                        </div>
                    )}
                    <Separator />
                    <div className="flex justify-between font-bold text-base">
                        <span>{t('Total', 'මුළු එකතුව')}</span>
                        <span>{formatPrice(order.totalAmount)}</span>
                    </div>
                </CardContent>
            </Card>

            {/* Delivery Info */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>{t('Delivery Information', 'බෙදාහැරීම් තොරතුරු')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <div>
                        <p className="text-muted-foreground text-xs mb-0.5">{t('Address', 'ලිපිනය')}</p>
                        <p className="font-medium">
                            {order.deliveryAddress.addressLine1}
                            {order.deliveryAddress.addressLine2 ? `, ${order.deliveryAddress.addressLine2}` : ''}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground text-xs mb-0.5">{t('City', 'නගරය')}</p>
                        <p className="font-medium">{order.deliveryAddress.city}</p>
                    </div>
                    <div>
                        <p className="text-muted-foreground text-xs mb-0.5">{t('Contact Phone', 'දුරකථන අංකය')}</p>
                        <p className="font-medium">{order.deliveryAddress.contactPhone}</p>
                    </div>
                    <Separator />
                    <div>
                        <p className="text-muted-foreground text-xs mb-0.5">{t('Delivery Slot', 'බෙදාහැරීම් වේලාව')}</p>
                        <p className="font-medium capitalize">
                            {order.deliverySlot.slot} &mdash; {order.deliverySlot.date}
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Back to orders button */}
            <div className="flex justify-center">
                <Button variant="outline" asChild>
                    <Link href="/orders">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        {t('Back to Orders', 'ඇණවුම් වෙත ආපසු')}
                    </Link>
                </Button>
            </div>
        </div>
    );
}
