"use client"

import { useState } from "react"
import Link from "next/link"
import { Plus, Minus, ShoppingCart, Leaf, Check, Star, Sparkles, Flame, Zap } from "lucide-react"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/app/context/LanguageContext"
import { useCart } from "@/app/context/CartContext"
import { getProductEmoji, formatPrice } from "@/app/lib/utils"
import { animateAddToCart } from "@/lib/cart-fly-animation"
import type { Product } from "@/app/types"

// ── Badge configuration with bilingual labels and styling ────────────
const badgeConfig: Record<
  string,
  {
    label: string
    labelSi: string
    icon: React.ElementType | null
    className: string
  }
> = {
  today_fresh: {
    label: "Fresh Today",
    labelSi: "\u0d85\u0daf\u0da7 \u0db1\u0dd0\u0dc0\u0dd4\u0db8\u0dca",
    icon: Leaf,
    className:
      "bg-[var(--fresh)] text-[var(--fresh-foreground)] border-transparent",
  },
  new_arrival: {
    label: "New",
    labelSi: "\u0d85\u0dbd\u0dd4\u0dad\u0dca",
    icon: Sparkles,
    className: "bg-foreground text-background border-transparent",
  },
  price_drop: {
    label: "Sale",
    labelSi: "\u0d85\u0da9\u0dd4\u0dba\u0dd2",
    icon: Flame,
    className: "bg-accent text-accent-foreground border-transparent",
  },
  best_seller: {
    label: "Best Seller",
    labelSi: "\u0db4\u0dca\u200d\u0dbb\u0dc0\u0dd3\u0dab",
    icon: Star,
    className:
      "bg-[var(--warning)] text-[var(--warning-foreground)] border-transparent",
  },
  limited: {
    label: "Limited",
    labelSi: "\u0dc3\u0dd3\u0db8\u0dd2\u0dad",
    icon: Zap,
    className: "bg-destructive text-white border-transparent",
  },
}

// ── Component ────────────────────────────────────────────────────────
interface ProductCardProps {
  product: Product
  className?: string
}

function ProductCard({ product, className }: ProductCardProps) {
  const { t } = useLanguage()
  const { addItem } = useCart()

  // Default to the first weight option
  const [selectedWeight, setSelectedWeight] = useState(
    product.weightOptions?.[0]?.weight ?? "1kg"
  )
  const [quantity, setQuantity] = useState(1)
  const [justAdded, setJustAdded] = useState(false)

  // ── Derived values ───────────────────────────────────────────────
  const selectedOption = product.weightOptions?.find(
    (w) => w.weight === selectedWeight
  )
  const rawPrice = selectedOption?.price ?? product.basePrice
  const displayPrice = Number.isFinite(Number(rawPrice)) ? Number(rawPrice) : 0
  const emoji = getProductEmoji(product.id)
  const isOutOfStock = product.stock <= 0

  // ── Handlers ─────────────────────────────────────────────────────
  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock || justAdded) return

    animateAddToCart({
      sourceElement: e.currentTarget as HTMLElement,
      itemGlyph: emoji,
    })

    addItem(product, quantity, { weight: selectedWeight })
    setJustAdded(true)
    setTimeout(() => {
      setJustAdded(false)
      setQuantity(1)
    }, 1200)
  }

  const handleQuantityChange = (
    e: React.MouseEvent,
    delta: number
  ) => {
    e.preventDefault()
    e.stopPropagation()
    setQuantity((prev) => Math.max(1, prev + delta))
  }

  const handleWeightSelect = (
    e: React.MouseEvent,
    weight: string
  ) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedWeight(weight)
  }

  // ── Collect visible badges (up to 2 product badges + organic) ──
  const visibleBadges = product.badges?.slice(0, 2) ?? []
  const showOrganic =
    product.type === "organic" &&
    !visibleBadges.includes("organic")

  return (
    <Link
      href={`/products/${product.id}`}
      className="block focus-visible:outline-none group"
    >
      <Card
        className={cn(
          "overflow-hidden border-border/50 py-0 gap-0 transition-all duration-300",
          "hover:shadow-md hover:border-border hover:-translate-y-0.5",
          isOutOfStock && "opacity-60",
          className
        )}
      >
        {/* ── Image / Emoji area ────────────────────────────────── */}
        <div className="relative aspect-square overflow-hidden bg-secondary/50">
          {/* Emoji display with hover zoom */}
          <div
            className={cn(
              "flex items-center justify-center w-full h-full",
              "transition-transform duration-700 ease-out",
              "group-hover:scale-110"
            )}
          >
            <span className="text-7xl select-none drop-shadow-sm">
              {emoji}
            </span>
          </div>

          {/* Badges overlay */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
            {visibleBadges.map((badge) => {
              const config = badgeConfig[badge]
              if (!config) return null
              const Icon = config.icon
              return (
                <Badge
                  key={badge}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide shadow-sm",
                    config.className
                  )}
                >
                  {Icon && <Icon className="size-3" />}
                  {t(config.label, config.labelSi)}
                </Badge>
              )
            })}
            {showOrganic && (
              <Badge
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide shadow-sm",
                  "bg-[var(--fresh)] text-[var(--fresh-foreground)] border-transparent"
                )}
              >
                <Leaf className="size-3" />
                {t("Organic", "\u0d9a\u0dcf\u0db6\u0db1\u0dd2\u0d9a")}
              </Badge>
            )}
          </div>

          {/* Out of stock overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[2px]">
              <span className="rounded-full bg-destructive px-3 py-1 text-xs font-bold text-white">
                {t("Out of Stock", "\u0db8\u0ddc\u0dba\u0dd2\u0db1\u0dca \u0db4\u0dd2\u0da7\u0da7")}
              </span>
            </div>
          )}
        </div>

        {/* ── Content ───────────────────────────────────────────── */}
        <CardContent className="px-3.5 pt-3 pb-0">
          {/* Product name */}
          <h3 className="text-sm font-semibold text-foreground leading-tight line-clamp-1">
            {t(product.name_en, product.name_si)}
          </h3>

          {/* Price */}
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-foreground">
              {formatPrice(displayPrice)}
            </span>
            <span className="text-[11px] text-muted-foreground font-medium">
              / {selectedWeight}
            </span>
          </div>

          {/* Weight selector pills */}
          {(product.weightOptions?.length || 0) > 1 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {product.weightOptions?.map((opt) => (
                <button
                  key={opt.weight}
                  onClick={(e) => handleWeightSelect(e, opt.weight)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all duration-200",
                    selectedWeight === opt.weight
                      ? "bg-foreground text-background shadow-sm"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  )}
                >
                  {opt.weight}
                </button>
              ))}
            </div>
          )}
        </CardContent>

        {/* ── Footer: Quantity + Add to Cart ────────────────────── */}
        <CardFooter className="px-3.5 pt-3 pb-3.5 gap-2">
          {/* Quantity stepper */}
          <div className="flex items-center rounded-full border border-border/60 bg-card">
            <Button
              variant="ghost"
              size="icon-sm"
              className="h-8 w-8 rounded-l-full rounded-r-none"
              onClick={(e) => handleQuantityChange(e, -1)}
              disabled={isOutOfStock}
            >
              <Minus className="size-3" />
            </Button>
            <span className="flex h-8 w-7 items-center justify-center text-xs font-bold text-foreground select-none">
              {quantity}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              className="h-8 w-8 rounded-r-full rounded-l-none"
              onClick={(e) => handleQuantityChange(e, 1)}
              disabled={isOutOfStock}
            >
              <Plus className="size-3" />
            </Button>
          </div>

          {/* Add to cart */}
          <Button
            onClick={handleAddToCart}
            disabled={justAdded || isOutOfStock}
            size="sm"
            className={cn(
              "flex-1 h-8 rounded-full gap-1.5 text-xs font-semibold transition-all duration-300",
              justAdded
                ? "bg-[var(--success)] text-[var(--success-foreground)]"
                : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20"
            )}
          >
            {justAdded ? (
              <>
                <Check className="size-3" />
                {t("Added!", "\u0d91\u0d9a\u0dad\u0dd4\u0dba\u0dd2!")}
              </>
            ) : (
              <>
                <ShoppingCart className="size-3" />
                {t("Add to Cart", "\u0d91\u0d9a\u0dad\u0dd4 \u0d9a\u0dbb\u0db1\u0dca\u0db1")}
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </Link>
  )
}

export { ProductCard }
export default ProductCard
