'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/app/context/LanguageContext'
import api from '@/app/lib/api'
import { getCategoryEmoji } from '@/app/lib/utils'
import type { Category } from '@/app/types'

export default function CategoriesPage() {
  const { t } = useLanguage()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<Category[]>('/categories').then((res) => {
      if (res.data) setCategories(res.data)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">
          {t('Shop by Category', 'කාණ්ඩ අනුව බලන්න')}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {t('Browse our fresh produce categories', 'අපගේ නැවුම් නිෂ්පාදන කාණ්ඩ බලන්න')}
        </p>
      </div>

      {/* Categories grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/products?category=${cat.id}`}
            className="group block"
          >
            <Card
              className={cn(
                'overflow-hidden py-0 gap-0 transition-all duration-300',
                'hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1 hover:border-primary/30'
              )}
            >
              {/* Emoji banner */}
              <div className="relative flex items-center justify-center h-40 bg-secondary/30 overflow-hidden">
                <span
                  className={cn(
                    'text-7xl select-none drop-shadow-sm',
                    'transition-transform duration-500 ease-out group-hover:scale-125'
                  )}
                >
                  {getCategoryEmoji(cat.id)}
                </span>
                <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent" />
              </div>

              {/* Content */}
              <CardContent className="px-5 pt-4 pb-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h2 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {t(cat.name_en, cat.name_si)}
                  </h2>
                  <Badge variant="secondary" className="rounded-full text-xs shrink-0">
                    {cat.icon}
                  </Badge>
                </div>

                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                  {t(cat.description_en, cat.description_si)}
                </p>

                <div className="flex items-center gap-1.5 text-sm font-medium text-primary group-hover:gap-3 transition-all">
                  {t('Browse Category', 'කාණ්ඩය බලන්න')}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Empty state */}
      {categories.length === 0 && !loading && (
        <div className="py-20 text-center">
          <div className="text-5xl mb-4">📦</div>
          <p className="text-lg font-semibold text-foreground">
            {t('No categories available', 'කාණ්ඩ නොමැත')}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('Check back soon for new categories', 'නව කාණ්ඩ සඳහා ඉක්මනින් නැවත බලන්න')}
          </p>
        </div>
      )}
    </main>
  )
}
