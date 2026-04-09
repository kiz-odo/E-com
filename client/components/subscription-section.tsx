'use client'

import Link from 'next/link'
import { Check, Leaf, Star, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/app/context/LanguageContext'
import { formatPrice } from '@/app/lib/utils'
import { cn } from '@/lib/utils'

const plans = [
  {
    id: 'weekly-box',
    name_en: 'Weekly Box',
    name_si: 'සතිපතා පෙට්ටිය',
    price: 1500,
    frequency_en: '/week',
    frequency_si: '/සතියකට',
    features_en: ['5-6 seasonal vegetables', 'Free delivery', 'Freshness guaranteed', 'Flexible skip/cancel'],
    features_si: ['කාලීන එළවළු 5-6ක්', 'නොමිලේ බෙදාහැරීම', 'නැවුම් බව සහතිකයි', 'නම්‍යශීලී මඟ හැරීම/අවලංගු කිරීම'],
  },
  {
    id: 'family-box',
    name_en: 'Family Box',
    name_si: 'පවුලේ පෙට්ටිය',
    price: 2500,
    frequency_en: '/week',
    frequency_si: '/සතියකට',
    popular: true,
    features_en: ['10-12 mixed vegetables & fruits', 'Free delivery', 'Recipe suggestions included', 'Priority morning delivery', 'Freshness guaranteed'],
    features_si: ['මිශ්‍ර එළවළු සහ පළතුරු 10-12ක්', 'නොමිලේ බෙදාහැරීම', 'වට්ටෝරු යෝජනා ඇතුළත්', 'ප්‍රමුඛතා උදෑසන බෙදාහැරීම', 'නැවුම් බව සහතිකයි'],
  },
  {
    id: 'monthly-box',
    name_en: 'Monthly Box',
    name_si: 'මාසික පෙට්ටිය',
    price: 3500,
    frequency_en: '/month',
    frequency_si: '/මාසයකට',
    features_en: ['15-20 premium vegetables', 'Includes organic options', 'Free delivery (4 deliveries)', 'Loyalty points bonus', 'Flexible schedule'],
    features_si: ['වාරික එළවළු 15-20ක්', 'කාබනික විකල්ප ඇතුළත්', 'නොමිලේ බෙදාහැරීම (බෙදාහැරීම් 4ක්)', 'පක්ෂපාතී ලකුණු ප්‍රසාද', 'නම්‍යශීලී කාලසටහන'],
  },
]

export default function SubscriptionSection() {
  const { t, lang } = useLanguage()

  return (
    <section className="py-12 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-4">
            <Leaf className="h-4 w-4" />
            {t('Save More', 'වැඩිපුර ඉතිරි කරන්න')}
          </div>
          <h2 className="text-3xl font-bold text-foreground">
            {t('Subscription Plans', 'දායකත්ව සැලසුම්')}
          </h2>
          <p className="mt-2 text-muted-foreground max-w-lg mx-auto">
            {t(
              'Get fresh vegetables delivered to your door regularly and save',
              'නිතිපතා නැවුම් එළවළු ඔබේ දොරකඩට ලබා ගෙන ඉතිරි කරන්න'
            )}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map(plan => {
            const featureList = lang === 'si' ? plan.features_si : plan.features_en
            return (
              <Card
                key={plan.id}
                className={cn(
                  'relative transition-all hover:shadow-lg',
                  plan.popular && 'border-primary shadow-md'
                )}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="gap-1 bg-primary text-primary-foreground px-3 py-1">
                      <Star className="h-3 w-3 fill-current" />
                      {t('Popular', 'ජනප්‍රිය')}
                    </Badge>
                  </div>
                )}

                <CardHeader className={cn('pb-3', plan.popular && 'pt-8')}>
                  <CardTitle className="text-lg">
                    {t(plan.name_en, plan.name_si)}
                  </CardTitle>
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
                  <ul className="space-y-2.5">
                    {featureList.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Link href="/subscriptions" className="block">
                    <Button
                      className="w-full gap-1"
                      variant={plan.popular ? 'default' : 'outline'}
                    >
                      {t('Subscribe', 'දායක වන්න')}
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
