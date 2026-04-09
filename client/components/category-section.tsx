"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { Card } from "@/components/ui/card"
import { useLanguage } from "@/app/context/LanguageContext"
import { api } from "@/app/lib/api"
import { getCategoryEmoji } from "@/app/lib/utils"
import type { Category } from "@/app/types"

export default function CategorySection() {
  const { t } = useLanguage()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await api.categories.getAll()
        if (res.success && res.data) {
          setCategories((res.data as Category[]).filter((c: Category) => c.isActive))
        }
      } catch (err) {
        console.error('Failed to fetch categories:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchCategories()
  }, [])

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <div className="h-3 w-20 bg-secondary rounded animate-pulse mb-3" />
            <div className="h-8 w-56 bg-secondary rounded animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-2xl bg-secondary animate-pulse" />
          ))}
        </div>
      </section>
    )
  }

  if (categories.length === 0) return null

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
      <div className="flex items-end justify-between mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-primary mb-2">
            {t("Browse by", "\u0dc0\u0dbb\u0dca\u0d9c \u0d85\u0db1\u0dd4\u0dc0")}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            {t("Shop by Category", "\u0dc0\u0dbb\u0dca\u0d9c\u0dba \u0d85\u0db1\u0dd4\u0dc0 \u0dc3\u0dcf\u0db4\u0dca\u0db4\u0dd4 \u0d9a\u0dbb\u0db1\u0dca\u0db1")}
          </h2>
        </div>
        <Link href="/products" className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group">
          {t("View All", "\u0dc3\u0dd2\u0dba\u0dbd\u0dca\u0dbd \u0db6\u0dbd\u0db1\u0dca\u0db1")}
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/products?category=${cat.id}`}
            className="block group"
          >
            <Card className="relative overflow-hidden rounded-2xl aspect-[3/4] border-border/50 bg-secondary/50 transition-all duration-500 hover:shadow-lg hover:shadow-foreground/[0.03] hover:-translate-y-0.5">
              {/* Emoji display */}
              <div className="absolute inset-0 flex items-center justify-center transition-transform duration-700 ease-out group-hover:scale-110">
                <span className="text-8xl sm:text-9xl select-none drop-shadow-sm opacity-80">
                  {getCategoryEmoji(cat.id)}
                </span>
              </div>

              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/20 to-transparent transition-opacity" />

              {/* Arrow indicator */}
              <div className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-card/20 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-300 group-hover:translate-x-0 translate-x-1">
                <ArrowUpRight className="h-3.5 w-3.5 text-card" />
              </div>

              {/* Content */}
              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
                <h3 className="text-base sm:text-lg font-bold text-card leading-tight">
                  {t(cat.name_en, cat.name_si)}
                </h3>
                <p className="text-[11px] font-medium text-card/60 mt-1">
                  {t(cat.description_en, cat.description_si)}
                </p>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  )
}
