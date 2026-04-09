'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
    Package, Heart, Star, Gift, Loader2
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAuth } from '@/app/context/AuthContext'
import { useLanguage } from '@/app/context/LanguageContext'

// Extracted Sub-components
import { ProfileTab } from './components/ProfileTab'
import { OrdersTab } from './components/OrdersTab'
import { LoyaltyTab } from './components/LoyaltyTab'

export default function AccountPage() {
    const { t } = useLanguage()
    const { user, loading: authLoading } = useAuth()
    const router = useRouter()

    // Redirect if not authenticated
    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login')
        }
    }, [authLoading, user, router])

    // Loading / not-authenticated guard
    if (authLoading || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    const userName = user.name || ''
    const userEmail = user.email || ''
    const loyaltyPoints = user.loyaltyPoints ?? 0

    const initials = userName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()

    return (
        <div className="min-h-screen bg-background">
            <main className="mx-auto max-w-5xl px-4 py-8">
                {/* ── Profile Header ── */}
                <div className="flex items-center gap-4 mb-8">
                    <Avatar className="h-16 w-16 text-lg">
                        <AvatarFallback className="bg-primary text-primary-foreground font-bold text-xl">
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold text-foreground truncate">{userName}</h1>
                        <p className="text-sm text-muted-foreground truncate">{userEmail}</p>
                    </div>
                    <div className="ml-auto hidden sm:flex items-center gap-3">
                        <Badge variant="secondary" className="gap-1.5 px-3 py-1.5 text-sm">
                            <Gift className="h-4 w-4" />
                            {loyaltyPoints.toLocaleString()} {t('pts', 'ලකුණු')}
                        </Badge>
                    </div>
                </div>

                {/* ── Tabs ── */}
                <Tabs defaultValue="orders" className="w-full">
                    <TabsList className="w-full justify-start mb-6 overflow-x-auto">
                        <TabsTrigger value="orders" className="gap-1.5">
                            <Package className="h-4 w-4" />
                            {t('Orders', 'ඇණවුම්')}
                        </TabsTrigger>
                        <TabsTrigger value="wishlist" className="gap-1.5">
                            <Heart className="h-4 w-4" />
                            {t('Wishlist', 'ප්‍රියතම')}
                        </TabsTrigger>
                        <TabsTrigger value="loyalty" className="gap-1.5">
                            <Star className="h-4 w-4" />
                            {t('Loyalty', 'පක්ෂපාතී')}
                        </TabsTrigger>
                        <TabsTrigger value="profile" className="gap-1.5">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                            {t('Profile', 'ප්‍රොෆයිලය')}
                        </TabsTrigger>
                    </TabsList>

                    {/* ── Orders Tab ── */}
                    <TabsContent value="orders" className="space-y-4">
                        <OrdersTab />
                    </TabsContent>

                    {/* ── Wishlist Tab ── */}
                    <TabsContent value="wishlist">
                        <Card>
                            <CardContent className="py-12 text-center">
                                <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                <h2 className="text-lg font-bold text-foreground">
                                    {t('Your Wishlist', 'ඔබේ ප්‍රියතම ලැයිස්තුව')}
                                </h2>
                                <p className="text-sm text-muted-foreground mt-1">
                                    {t(
                                        'Items you save will appear here',
                                        'ඔබ save කරන අයිතම මෙහි පෙන්වනු ලැබේ'
                                    )}
                                </p>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* ── Loyalty Tab ── */}
                    <TabsContent value="loyalty" className="space-y-6">
                        <LoyaltyTab />
                    </TabsContent>

                    {/* ── Profile Tab ── */}
                    <TabsContent value="profile" className="space-y-6">
                        <ProfileTab />
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    )
}
