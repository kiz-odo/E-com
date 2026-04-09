'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import { useLanguage } from '@/app/context/LanguageContext';
import api from '@/app/lib/api';

export default function NewSubscriptionPage() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const router = useRouter();
    const [frequency, setFrequency] = useState<'weekly' | 'biweekly' | 'monthly'>('weekly');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!user) {
            router.push('/login');
        }
    }, [user, router]);

    if (!user) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const deliveryAddress = user.addresses?.[0];
        if (!deliveryAddress) {
            alert('Please add a delivery address before creating a subscription.');
            return;
        }

        setLoading(true);
        // Simplified: would need product selection UI
        const subData = { frequency, items: [], deliveryAddress };
        const res = await api.post('/subscriptions', subData);
        setLoading(false);
        if (res.success) {
            router.push('/subscriptions');
        }
    };

    return (
        <div className="container">
            <div className="page-header">
                <h1 className="page-title">{t('Create Subscription', 'දායකත්වය නිර්මාණය කරන්න')}</h1>
            </div>

            <div style={{ maxWidth: 600 }}>
                <div className="card" style={{ padding: 'var(--space-6)' }}>
                    <form onSubmit={handleSubmit}>
                        <div className="input-group">
                            <label className="input-label">Delivery Frequency</label>
                            <select className="input" value={frequency} onChange={e => setFrequency(e.target.value as typeof frequency)}>
                                <option value="weekly">Weekly</option>
                                <option value="biweekly">Every 2 Weeks</option>
                                <option value="monthly">Monthly</option>
                            </select>
                        </div>

                        <div style={{ padding: 'var(--space-6)', background: 'var(--color-bg)', borderRadius: 'var(--radius-lg)', marginBottom: 'var(--space-6)' }}>
                            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                                📦 Product selection UI would go here. Users would be able to search and add products with quantities and weights.
                            </p>
                        </div>

                        <button className="btn btn-primary w-full" type="submit" disabled={loading}>
                            {loading ? 'Creating...' : 'Create Subscription'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
