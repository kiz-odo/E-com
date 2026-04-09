'use client'

import { useState, useEffect } from 'react'
import { Package, Clock, ChevronRight, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useLanguage } from '@/app/context/LanguageContext'
import { formatPrice } from '@/app/lib/utils'
import api from '@/app/lib/api'
import type { Order, OrderStatus } from '@/app/types'

const statusVariantMap: Record<OrderStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    pending: 'outline',
    confirmed: 'secondary',
    processing: 'secondary',
    out_for_delivery: 'default',
    delivered: 'default',
    cancelled: 'destructive',
}

const statusLabelMap: Record<OrderStatus, { en: string; si: string }> = {
    pending: { en: 'Pending', si: 'පොරොත්තුවේ' },
    confirmed: { en: 'Confirmed', si: 'තහවුරු කරන ලදී' },
    processing: { en: 'Processing', si: 'සකසමින්' },
    out_for_delivery: { en: 'Out for Delivery', si: 'බෙදාහැරීමට පිටත්ව ගියා' },
    delivered: { en: 'Delivered', si: 'බෙදා හරින ලදී' },
    cancelled: { en: 'Cancelled', si: 'අවලංගු කරන ලදී' },
}

export function OrdersTab() {
    const { t } = useLanguage()
    const [orders, setOrders] = useState<Order[]>([])
    const [ordersLoading, setOrdersLoading] = useState(true)

    useEffect(() => {
        let mounted = true
        const fetchOrders = async () => {
            try {
                const res = await api.get<Order[]>('/orders/history')
                if (mounted && res.success && res.data) {
                    setOrders(res.data)
                }
            } catch {
                // silently fail
            } finally {
                if (mounted) setOrdersLoading(false)
            }
        }
        fetchOrders()
        return () => { mounted = false }
    }, [])

    return (
        <div className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">
                {t('Order History', 'ඇණවුම් ඉතිහාසය')}
            </h2>

            {ordersLoading && (
                <div className="flex justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
            )}

            {!ordersLoading && orders.length === 0 && (
                <Card>
                    <CardContent className="py-12 text-center">
                        <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-lg font-semibold text-foreground">
                            {t('No orders yet', 'තවම ඇණවුම් නැත')}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                            {t('Your order history will appear here', 'ඔබේ ඇණවුම් ඉතිහාසය මෙහි පෙන්වනු ලැබේ')}
                        </p>
                    </CardContent>
                </Card>
            )}

            {orders.map((order) => (
                <Card key={order.id}>
                    <CardContent className="flex items-center gap-4 py-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                            <Package className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-semibold text-foreground">{order.id}</h3>
                                <Badge variant={statusVariantMap[order.status]}>
                                    {t(
                                        statusLabelMap[order.status].en,
                                        statusLabelMap[order.status].si
                                    )}
                                </Badge>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-'}
                                </span>
                                <span>
                                    {(order.items?.length ?? 0)} {t('items', 'අයිතම')}
                                </span>
                            </div>
                        </div>
                        <div className="text-right shrink-0">
                            <p className="font-bold text-foreground">
                                {formatPrice(order.totalAmount)}
                            </p>
                            <button className="text-xs text-primary hover:text-primary/80 font-medium flex items-center gap-0.5 ml-auto mt-1">
                                {t('Details', 'විස්තර')} <ChevronRight className="h-3 w-3" />
                            </button>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}
