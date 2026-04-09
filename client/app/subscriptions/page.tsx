'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Package, RefreshCw, Leaf, ChevronRight, Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/app/context/LanguageContext';
import { formatPrice } from '@/app/lib/utils';
import { cn } from '@/lib/utils';

interface PlanFeature {
    text_en: string;
    text_si: string;
}

interface SubscriptionPlan {
    id: string;
    name_en: string;
    name_si: string;
    price: number;
    frequency_en: string;
    frequency_si: string;
    popular?: boolean;
    features: PlanFeature[];
}

const plans: SubscriptionPlan[] = [
    {
        id: 'weekly-box',
        name_en: 'Weekly Box',
        name_si: 'සතිපතා පෙට්ටිය',
        price: 1500,
        frequency_en: '/week',
        frequency_si: '/සතියකට',
        features: [
            { text_en: '5-6 seasonal vegetables', text_si: 'කාලීන එළවළු 5-6ක්' },
            { text_en: 'Free delivery', text_si: 'නොමිලේ බෙදාහැරීම' },
            { text_en: 'Freshness guaranteed', text_si: 'නැවුම් බව සහතිකයි' },
            { text_en: 'Flexible skip/cancel', text_si: 'නම්‍යශීලී මඟ හැරීම/අවලංගු කිරීම' },
        ],
    },
    {
        id: 'family-box',
        name_en: 'Family Box',
        name_si: 'පවුලේ පෙට්ටිය',
        price: 2500,
        frequency_en: '/week',
        frequency_si: '/සතියකට',
        popular: true,
        features: [
            { text_en: '10-12 mixed vegetables & fruits', text_si: 'මිශ්‍ර එළවළු සහ පළතුරු 10-12ක්' },
            { text_en: 'Free delivery', text_si: 'නොමිලේ බෙදාහැරීම' },
            { text_en: 'Recipe suggestions included', text_si: 'වට්ටෝරු යෝජනා ඇතුළත්' },
            { text_en: 'Priority morning delivery', text_si: 'ප්‍රමුඛතා උදෑසන බෙදාහැරීම' },
            { text_en: 'Freshness guaranteed', text_si: 'නැවුම් බව සහතිකයි' },
        ],
    },
    {
        id: 'monthly-box',
        name_en: 'Monthly Box',
        name_si: 'මාසික පෙට්ටිය',
        price: 3500,
        frequency_en: '/month',
        frequency_si: '/මාසයකට',
        features: [
            { text_en: '15-20 premium vegetables', text_si: 'වාරික එළවළු 15-20ක්' },
            { text_en: 'Includes organic options', text_si: 'කාබනික විකල්ප ඇතුළත්' },
            { text_en: 'Free delivery (4 deliveries)', text_si: 'නොමිලේ බෙදාහැරීම (බෙදාහැරීම් 4ක්)' },
            { text_en: 'Loyalty points bonus', text_si: 'පක්ෂපාතී ලකුණු ප්‍රසාද' },
            { text_en: 'Flexible schedule', text_si: 'නම්‍යශීලී කාලසටහන' },
        ],
    },
];

export default function SubscriptionsPage() {
    const { t } = useLanguage();
    const [activeTab, setActiveTab] = useState('browse');

    return (
        <div className="container mx-auto max-w-5xl px-4 py-8 pb-24">
            {/* Header */}
            <div className="mb-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-4">
                    <Package className="h-4 w-4" />
                    {t('Fresh Deliveries', 'නැවුම් බෙදාහැරීම්')}
                </div>
                <h1 className="text-3xl font-bold text-foreground">
                    {t('Subscriptions', 'දායකත්ව')}
                </h1>
                <p className="mt-1 text-muted-foreground">
                    {t(
                        'Get fresh vegetables delivered to your door regularly',
                        'නිතිපතා නැවුම් එළවළු ඔබේ දොරකඩට ලබා ගන්න'
                    )}
                </p>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="bg-muted">
                    <TabsTrigger value="browse">
                        {t('Browse Plans', 'සැලසුම් බලන්න')}
                    </TabsTrigger>
                    <TabsTrigger value="my-subscriptions">
                        {t('My Subscriptions', 'මගේ දායකත්ව')}
                    </TabsTrigger>
                </TabsList>

                {/* Browse Plans Tab */}
                <TabsContent value="browse" className="space-y-6">
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {plans.map(plan => (
                            <Card
                                key={plan.id}
                                className={cn(
                                    'relative transition-all hover:shadow-lg',
                                    plan.popular && 'border-primary shadow-md'
                                )}
                            >
                                {/* Popular Badge */}
                                {plan.popular && (
                                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                                        <Badge className="gap-1 bg-primary text-primary-foreground px-3 py-1">
                                            <Star className="h-3 w-3 fill-current" />
                                            {t('Popular', 'ජනප්‍රිය')}
                                        </Badge>
                                    </div>
                                )}

                                <CardHeader className={cn('pb-3', plan.popular && 'pt-8')}>
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-lg">
                                            {t(plan.name_en, plan.name_si)}
                                        </CardTitle>
                                        <Leaf className="h-5 w-5 text-primary" />
                                    </div>
                                    <div className="mt-2">
                                        <span className="text-3xl font-bold text-primary">
                                            {formatPrice(plan.price)}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {t(plan.frequency_en, plan.frequency_si)}
                                        </span>
                                    </div>
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    {/* Features */}
                                    <ul className="space-y-2.5">
                                        {plan.features.map((feature, i) => (
                                            <li key={i} className="flex items-start gap-2 text-sm">
                                                <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                                                <span className="text-muted-foreground">
                                                    {t(feature.text_en, feature.text_si)}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>

                                    {/* Subscribe Button */}
                                    <Link href="/subscriptions/new" className="block">
                                        <Button
                                            className={cn(
                                                'w-full gap-1',
                                                plan.popular
                                                    ? ''
                                                    : 'variant-outline'
                                            )}
                                            variant={plan.popular ? 'default' : 'outline'}
                                        >
                                            {t('Subscribe', 'දායක වන්න')}
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </Link>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </TabsContent>

                {/* My Subscriptions Tab */}
                <TabsContent value="my-subscriptions">
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                            <RefreshCw className="mb-4 h-12 w-12 text-muted-foreground/40" />
                            <h3 className="text-lg font-semibold text-foreground">
                                {t('No active subscriptions', 'සක්‍රිය දායකත්ව නොමැත')}
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                                {t(
                                    'Start a subscription to get fresh veggies delivered regularly to your doorstep.',
                                    'ඔබේ දොරකඩට නිතිපතා නැවුම් එළවළු ලබා ගැනීමට දායකත්වයක් ආරම්භ කරන්න.'
                                )}
                            </p>
                            <Button
                                className="mt-6 gap-2"
                                onClick={() => setActiveTab('browse')}
                            >
                                <Package className="h-4 w-4" />
                                {t('Browse Plans', 'සැලසුම් බලන්න')}
                            </Button>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
