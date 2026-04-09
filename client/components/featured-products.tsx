"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useLanguage } from "@/app/context/LanguageContext"
import { api } from "@/app/lib/api"
import ProductCard from "@/components/product-card"
import type { Product } from "@/app/types"

export default function FeaturedProducts() {
  const { t } = useLanguage()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchProducts() {
      try {
        const res = await api.products.getAll()
        if (res.success && res.data) {
          const featured = (res.data as Product[]).filter(
            (p: Product) =>
              p.isActive &&
              p.badges &&
              (p.badges.includes("today_fresh") || p.badges.includes("organic") || p.type === "organic")
          )
          setProducts(featured.slice(0, 4))
        }
      } catch (err) {
        console.error('Failed to fetch featured products:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [])

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <div className="h-3 w-32 bg-secondary rounded animate-pulse mb-3" />
            <div className="h-8 w-56 bg-secondary rounded animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-square rounded-2xl bg-secondary animate-pulse" />
              <div className="h-4 w-3/4 bg-secondary rounded animate-pulse" />
              <div className="h-5 w-1/2 bg-secondary rounded animate-pulse" />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (products.length === 0) return null

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
      <div className="flex items-end justify-between mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-primary mb-2">
            {t("Handpicked for You", "\u0d94\u0db6 \u0dc0\u0dd9\u0db1\u0dd4\u0dc0\u0dd9\u0db1\u0dca \u0dad\u0ddd\u0dbb\u0dcf\u0d9c\u0dad\u0dca")}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            {t("Today's Fresh Picks", "\u0d85\u0daf\u0da7 \u0db1\u0dd0\u0dc0\u0dd4\u0db8\u0dca")}
          </h2>
        </div>
        <Link href="/products" className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group">
          {t("View All", "\u0dc3\u0dd2\u0dba\u0dbd\u0dca\u0dbd \u0db6\u0dbd\u0db1\u0dca\u0db1")}
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
