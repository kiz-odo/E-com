'use client';

import { useEffect, useRef, useState } from 'react';
import { MapPin, Phone, Navigation, Radio } from 'lucide-react';
import { Order, OrderStatus } from '@/app/types';
import { formatPrice } from '@/app/lib/utils';
import api from '@/app/lib/api';

export default function DriverDashboard() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [slotFilter, setSlotFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');
    const [loading, setLoading] = useState(true);
    const [sharing, setSharing] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);
    const watchIdRef = useRef<number | null>(null);

    useEffect(() => {
        api.get<Order[]>('/driver/deliveries').then(res => {
            if (res.data) setOrders(res.data);
            setLoading(false);
        });
    }, []);

    const hasActiveDelivery = orders.some(o => o.status === 'out_for_delivery');

    const stopSharing = () => {
        if (watchIdRef.current !== null && typeof navigator !== 'undefined') {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
        }
        setSharing(false);
    };

    const startSharing = () => {
        setLocationError(null);
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setLocationError('Geolocation is not supported on this device');
            return;
        }
        // Guard against starting a second watcher before the first GPS fix arrives.
        if (watchIdRef.current !== null) return;
        setSharing(true);
        watchIdRef.current = navigator.geolocation.watchPosition(
            (pos) => {
                api.driver.updateLocation(pos.coords.latitude, pos.coords.longitude);
            },
            (err) => {
                setLocationError(err.message || 'Failed to get your location');
                stopSharing();
            },
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
        );
    };

    // Clean up the geolocation watcher on unmount.
    useEffect(() => () => stopSharing(), []);

    const filteredOrders = orders.filter(o => {
        if (slotFilter === 'all') return true;
        return o.deliverySlot.slot === slotFilter;
    });

    const updateStatus = async (id: string, status: OrderStatus) => {
        const res = await api.put(`/driver/deliveries/${id}/status`, { status });
        if (res.success) {
            setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
        }
    };

    const openMaps = (address: string, city: string) => {
        const query = encodeURIComponent(`${address}, ${city}, Sri Lanka`);
        window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
    };

    if (loading) return <div className="spinner" />;

    return (
        <div className="container" style={{ paddingTop: 'var(--space-8)', paddingBottom: 'var(--space-16)' }}>
            <div className="page-header">
                <h1 className="page-title">📦 Today&apos;s Deliveries</h1>
                <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--space-2)' }}>
                    {filteredOrders.length} deliveries assigned to you
                </p>
            </div>

            {/* Live location sharing — lets customers track active deliveries */}
            <div style={{ marginBottom: 'var(--space-6)' }}>
                <button
                    className={`btn ${sharing ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={sharing ? stopSharing : startSharing}
                >
                    <Radio size={16} className={sharing ? 'animate-pulse' : ''} />
                    {sharing ? 'Stop Sharing Location' : 'Share Live Location'}
                </button>
                {sharing && (
                    <span style={{ marginLeft: 'var(--space-3)', fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>
                        📍 Broadcasting to {orders.filter(o => o.status === 'out_for_delivery').length} active delivery(s)
                    </span>
                )}
                {!sharing && hasActiveDelivery && (
                    <span style={{ marginLeft: 'var(--space-3)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                        You have active deliveries — share your location so customers can track you.
                    </span>
                )}
                {locationError && (
                    <p style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-sm)', color: 'var(--color-danger, #dc2626)' }}>
                        {locationError}
                    </p>
                )}
            </div>

            {/* Slot Filter */}
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
                {['all', 'morning', 'afternoon', 'evening'].map(slot => (
                    <button
                        key={slot}
                        className={`btn ${slotFilter === slot ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                        onClick={() => setSlotFilter(slot as typeof slotFilter)}
                        style={{ textTransform: 'capitalize' }}
                    >
                        {slot === 'all' ? 'All Slots' : slot}
                    </button>
                ))}
            </div>

            {/* Deliveries */}
            {filteredOrders.length === 0 ? (
                <div className="empty-state">
                    <div style={{ fontSize: '5rem', marginBottom: 'var(--space-4)' }}>🚚</div>
                    <h3 className="empty-state-title">No deliveries for this slot</h3>
                </div>
            ) : (
                filteredOrders.map(order => (
                    <div key={order.id} className="delivery-card">
                        <div className="delivery-card-header">
                            <div className="delivery-card-id">Order #{order.id.slice(-6)}</div>
                            <span style={{
                                padding: 'var(--space-1) var(--space-3)',
                                borderRadius: 'var(--radius-full)',
                                fontSize: 'var(--font-size-xs)',
                                fontWeight: 600,
                                textTransform: 'capitalize',
                                background: 'var(--color-primary-50)',
                                color: 'var(--color-primary)',
                            }}>
                                {order.deliverySlot.slot}
                            </span>
                        </div>

                        <div className="delivery-card-address">
                            <MapPin size={18} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 600, marginBottom: 'var(--space-1)' }}>
                                    {order.deliveryAddress.addressLine1}
                                </div>
                                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                                    {order.deliveryAddress.city} {order.deliveryAddress.postalCode}
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-sm)' }}>
                            <Phone size={16} style={{ color: 'var(--color-text-muted)' }} />
                            <a href={`tel:${order.deliveryAddress.contactPhone}`} style={{ color: 'var(--color-primary)', fontWeight: 500 }}>
                                {order.deliveryAddress.contactPhone}
                            </a>
                        </div>

                        <div style={{ padding: 'var(--space-3)', background: 'var(--color-bg)', borderRadius: 'var(--radius-lg)', marginBottom: 'var(--space-4)' }}>
                            <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-2)' }}>
                                Items ({order.items.length})
                            </div>
                            {order.items.map((item, i) => (
                                <div key={i} style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                                    • {item.productName_en} - {item.weight} × {item.quantity}
                                </div>
                            ))}
                            <div style={{ fontWeight: 700, marginTop: 'var(--space-2)', fontSize: 'var(--font-size-sm)' }}>
                                Total: {formatPrice(order.totalAmount)}
                            </div>
                        </div>

                        <div className="delivery-card-actions">
                            <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => openMaps(order.deliveryAddress.addressLine1, order.deliveryAddress.city)}
                            >
                                <Navigation size={14} /> Navigate
                            </button>
                            {order.status === 'confirmed' && (
                                <button className="btn btn-primary btn-sm" onClick={() => updateStatus(order.id, 'processing')}>
                                    Start Processing
                                </button>
                            )}
                            {order.status === 'processing' && (
                                <button className="btn btn-primary btn-sm" onClick={() => updateStatus(order.id, 'out_for_delivery')}>
                                    Out for Delivery
                                </button>
                            )}
                            {order.status === 'out_for_delivery' && (
                                <button className="btn btn-primary btn-sm" onClick={() => updateStatus(order.id, 'delivered')}>
                                    Mark Delivered
                                </button>
                            )}
                            {order.status === 'delivered' && (
                                <span className="badge badge-fresh">Delivered ✓</span>
                            )}
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}
