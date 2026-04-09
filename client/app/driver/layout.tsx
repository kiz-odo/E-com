'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Home } from 'lucide-react';
import { useAuth } from '@/app/context/AuthContext';
import { useEffect } from 'react';

export default function DriverLayout({ children }: { children: React.ReactNode }) {
    const { user, loading, logout } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && (!user || user.role !== 'driver')) {
            router.push('/');
        }
    }, [user, loading, router]);

    if (loading) {
        return <div className="spinner" style={{ margin: '100px auto' }} />;
    }

    if (!user || user.role !== 'driver') {
        return null;
    }

    return (
        <div>
            <div style={{
                background: 'var(--color-text)',
                color: 'white',
                padding: 'var(--space-4) 0',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
            }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                        <span style={{ fontSize: '1.5rem' }}>🚚</span>
                        <div>
                            <div style={{ fontWeight: 700 }}>Driver Dashboard</div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.6)' }}>
                                {user.name}
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                        <Link href="/" className="btn btn-ghost" style={{ color: 'white' }}>
                            <Home size={16} /> Home
                        </Link>
                        <button className="btn btn-ghost" style={{ color: 'white' }} onClick={() => { logout(); router.push('/'); }}>
                            <LogOut size={16} /> Logout
                        </button>
                    </div>
                </div>
            </div>
            <div>{children}</div>
        </div>
    );
}
