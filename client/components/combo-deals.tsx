"use client"

import { useEffect, useState, type MouseEvent } from "react"
import { Percent, ShoppingCart, Check } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/app/context/LanguageContext"
import { useCart } from "@/app/context/CartContext"
import { useAuth } from "@/app/context/AuthContext"
import { api } from "@/app/lib/api"
import { formatPrice, getProductEmoji } from "@/app/lib/utils"
import { animateAddToCart } from "@/lib/cart-fly-animation"
import { toast } from "sonner"
import type { Combo, Product } from "@/app/types"

export default function ComboDeals() {
  const { t } = useLanguage()
  const { addItem } = useCart()
  const { user, loading: authLoading } = useAuth()
  const [combos, setCombos] = useState<Combo[]>([])
  const [loading, setLoading] = useState(true)
  const [addedId, setAddedId] = useState<string | null>(null)

  useEffect(() => {
    async function fetchCombos() {
      try {
        const res = await api.combos.getAll()
        if (res.success && res.data) {
          setCombos((res.data as Combo[]).filter((c: Combo) => c.isActive))
        }
      } catch (err) {
        console.error('Failed to fetch combos:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchCombos()
  }, [])

  const handleAddCombo = async (combo: Combo, e?: MouseEvent<HTMLButtonElement>) => {
    if (addedId === combo.id) return

    if (authLoading) {
      toast.info('Checking your session. Please try again in a moment.')
      return
    }

    if (!user) {
      toast.error('Please log in to add combo deals to your cart.')
      return
    }

    const firstComboProduct = combo.itemsWithDetails?.find((item) => item.product)?.product
    if (e?.currentTarget) {
      animateAddToCart({
        sourceElement: e.currentTarget,
        itemGlyph: firstComboProduct ? getProductEmoji(firstComboProduct.id) : "\u{1F4E6}",
      })
    }

    const comboItems: Array<{ product?: Product | null; productId?: string; quantity?: number; weight: string }> =
      combo.itemsWithDetails && combo.itemsWithDetails.length > 0
        ? combo.itemsWithDetails.map((item) => ({
            product: item.product,
            productId: item.productId,
            quantity: item.quantity,
            weight: item.weight,
          }))
        : (combo.items || []).map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            weight: item.weight,
          }))

    if (comboItems.length === 0) {
      toast.error('This combo has no purchasable items right now.')
      return
    }

    try {
      let addedCount = 0

      for (const item of comboItems) {
        let product = item.product ?? null
        const productId = product?.id || item.productId

        if (!product && productId) {
          const productRes = await api.products.getById(productId)
          if (productRes.success && productRes.data) {
            product = productRes.data
          }
        }

        if (!product) {
          continue
        }

        await addItem(product, item.quantity ?? 1, { weight: item.weight })
        addedCount += 1
      }

      if (addedCount === 0) {
        toast.error('Combo products are currently unavailable.')
        return
      }

      setAddedId(combo.id)
      setTimeout(() => setAddedId(null), 1200)
    } catch {
      toast.error('Failed to add combo items. Please try again.')
    }
  }

  if (loading) {
    return (
      <section className="bg-secondary/30 border-y border-border/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="flex items-end justify-between mb-8">
            <div>
              <div className="h-3 w-20 bg-secondary rounded animate-pulse mb-3" />
              <div className="h-8 w-48 bg-secondary rounded animate-pulse" />
            </div>
          </div>
          <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="h-56 rounded-2xl bg-secondary animate-pulse" />
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (combos.length === 0) return null

  return (
    <section className="bg-secondary/30 border-y border-border/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-accent mb-2">
              {t("Save More", "\u0dc0\u0dd0\u0da9\u0dd2 \u0d89\u0dad\u0dd2\u0dbb\u0dd2\u0dba\u0d9a\u0dca")}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {t("Combo Deals", "\u0d9a\u0ddc\u0db8\u0dca\u0db6\u0ddd \u0d9c\u0db1\u0dd4\u0daf\u0dd9\u0db1\u0dd4")}
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
          {combos.map((combo) => {
            const listPrice = Number(combo.originalPrice)
            const dealPrice = Number(combo.comboPrice)
            const discountPercent =
              Number.isFinite(listPrice) &&
              listPrice > 0 &&
              Number.isFinite(dealPrice)
                ? Math.max(0, Math.round(((listPrice - dealPrice) / listPrice) * 100))
                : null
            const isAdded = addedId === combo.id

            return (
              <Card
                key={combo.id}
                className="group relative overflow-hidden rounded-2xl border-border/40 shadow-sm hover:shadow-lg hover:shadow-foreground/3 transition-all duration-500 py-0"
              >
                <div className="flex flex-col sm:flex-row">
                  {/* Image / Emoji area */}
                  <div className="relative w-full sm:w-48 h-48 sm:h-auto shrink-0 overflow-hidden bg-secondary/50 flex items-center justify-center">
                    <div className="transition-transform duration-700 ease-out group-hover:scale-110">
                      <span className="text-7xl select-none drop-shadow-sm">
                        {combo.itemsWithDetails && combo.itemsWithDetails.length > 0
                          ? combo.itemsWithDetails
                              .slice(0, 3)
                              .map((item) =>
                                item.product ? getProductEmoji(item.product.id) : "\u{1F4E6}"
                              )
                              .join('')
                          : "\u{1F4E6}"}
                      </span>
                    </div>

                    {/* Discount badge — hidden if list price missing or zero (avoids NaN / misleading %) */}
                    {discountPercent !== null && discountPercent > 0 ? (
                      <Badge className="absolute top-3 left-3 rounded-full bg-accent text-accent-foreground px-2.5 py-1 text-[11px] font-bold shadow-sm border-transparent">
                        <Percent className="h-3 w-3 mr-1" />
                        {discountPercent}% OFF
                      </Badge>
                    ) : null}
                  </div>

                  {/* Content */}
                  <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-bold text-foreground">
                        {t(combo.name_en, combo.name_si)}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed mt-1.5 mb-4">
                        {t(combo.description_en, combo.description_si)}
                      </p>

                      {/* Item tags */}
                      <div className="flex flex-wrap gap-1.5 mb-5">
                        {combo.itemsWithDetails && combo.itemsWithDetails.length > 0
                          ? combo.itemsWithDetails.map((item, idx) => (
                              <Badge
                                key={idx}
                                variant="secondary"
                                className="rounded-full px-2.5 py-1 text-[11px] font-medium"
                              >
                                {item.product
                                  ? t(item.product.name_en, item.product.name_si)
                                  : item.productId}
                                {(item.quantity ?? 1) > 1 && ` x${item.quantity}`}
                              </Badge>
                            ))
                          : (combo.items ?? []).map((item, idx) => (
                              <Badge
                                key={idx}
                                variant="secondary"
                                className="rounded-full px-2.5 py-1 text-[11px] font-medium"
                              >
                                {item.productId} ({item.weight})
                              </Badge>
                            ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-foreground">
                          {formatPrice(combo.comboPrice)}
                        </span>
                        <span className="text-sm text-muted-foreground line-through">
                          {formatPrice(combo.originalPrice)}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        onClick={(e) => handleAddCombo(combo, e)}
                        disabled={isAdded}
                        className={`rounded-full gap-1.5 text-xs font-semibold h-9 px-4 transition-all duration-300 ${
                          isAdded
                            ? 'bg-green-500 text-white hover:bg-green-500'
                            : 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3 w-3" />
                            {t("Added!", "\u0d91\u0d9a\u0dad\u0dd4\u0dba\u0dd2!")}
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="h-3 w-3" />
                            {t("Add to Cart", "\u0d91\u0d9a\u0dad\u0dd4 \u0d9a\u0dbb\u0db1\u0dca\u0db1")}
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
