'use client'

import { Star } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/app/context/AuthContext'
import { useLanguage } from '@/app/context/LanguageContext'
import { formatPrice } from '@/app/lib/utils'

export function LoyaltyTab() {
    const { t } = useLanguage()
    const { user } = useAuth()

    if (!user) return null
    const loyaltyPoints = user.loyaltyPoints ?? 0

    return (
        <div className="space-y-6">
            <Card>
                <CardContent className="pt-2">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <Star className="h-7 w-7 fill-current" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-foreground">
                                {loyaltyPoints.toLocaleString()} {t('Points')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {t(`Equivalent to ${formatPrice(Math.floor(loyaltyPoints / 10))} discount`)}
                            </p>
                        </div>
                    </div>

                    <Separator className="mb-4" />

                    <div className="rounded-xl bg-muted p-4">
                        <p className="text-sm text-foreground font-medium mb-2">
                            {t('How it works')}
                        </p>
                        <ul className="space-y-1.5 text-sm text-muted-foreground list-disc list-inside">
                            <li>{t('Earn 10 points for every Rs.100 spent')}</li>
                            <li>{t('100 points = Rs.10 discount')}</li>
                            <li>{t('Redeem at checkout')}</li>
                        </ul>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
