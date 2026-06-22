"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Truck, ShieldCheck, Leaf, Clock, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/app/context/LanguageContext"

export default function HeroSection() {
  const { t } = useLanguage()

  return (
    <section className="relative overflow-hidden">
      {/* Subtle background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/[0.03] blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-accent/[0.03] blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center py-12 sm:py-16 lg:py-24">
          {/* Text content */}
          <div className="max-w-xl">
            {/* Pill badge */}
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/8 border border-primary/10 px-4 py-1.5 mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold text-primary tracking-wide">
                {t("Farm Fresh, Daily Delivered", "\u0d9c\u0ddc\u0dc0\u0dd2\u0db4\u0dbd\u0dd9\u0db1\u0dca \u0daf\u0dd2\u0db1\u0db4\u0dad\u0dcf \u0d94\u0db6 \u0dc0\u0dd9\u0dad\u0da7")}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.08] tracking-tight text-foreground text-balance">
              {t("Fresh from the ", "\u0d9c\u0ddc\u0dc0\u0dd2\u0db4\u0dbd\u0dd9\u0db1\u0dca ")}
              <span className="relative inline-block">
                <span className="relative z-10 text-primary">{t("farm", "\u0db1\u0dd0\u0dc0\u0dd4\u0db8\u0dca\u0dc0")}</span>
                <span className="absolute bottom-1 left-0 right-0 h-3 bg-primary/10 rounded-sm -z-0" />
              </span>
              {t(", straight to your kitchen", " \u0d94\u0db6\u0dda \u0db8\u0dd4\u0dc5\u0dd4\u0dad\u0dd0\u0db1\u0dca\u0d9c\u0dd9\u0da7")}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed max-w-md">
              {t(
                "Order fresh vegetables, fruits, and spices from local Sri Lankan farms. Quality guaranteed with same-day delivery.",
                "\u0db4\u0dca\u200d\u0dbb\u0dcf\u0daf\u0dda\u0dc1\u0dd3\u0dba \u0d9c\u0ddc\u0dc0\u0dd2\u0db4\u0dbd\u0dca \u0dc0\u0dbd\u0dd2\u0db1\u0dca \u0db1\u0dd0\u0dc0\u0dd4\u0db8\u0dca \u0d91\u0dc5\u0dc0\u0dc5\u0dd4, \u0db4\u0dc5\u0dad\u0dd4\u0dbb\u0dd4 \u0dc3\u0dc4 \u0d9a\u0dd4\u0dc5\u0dd4\u0db6\u0da9\u0dd4 \u0d87\u0dab\u0dc0\u0dd4\u0db8\u0dca \u0d9a\u0dbb\u0db1\u0dca\u0db1. \u0d91\u0daf\u0dd2\u0db1\u0db8 \u0db6\u0dd9\u0daf\u0dcf\u0dc4\u0dd0\u0dbb\u0dd3\u0db8."
              )}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products">
                <Button size="lg" className="rounded-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20 px-7 h-12 text-sm font-semibold">
                  {t("Shop Now", "\u0daf\u0dd0\u0db1\u0dca \u0db8\u0dd2\u0dbd\u0da7 \u0d9c\u0db1\u0dca\u0db1")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/deals">
                <Button size="lg" variant="outline" className="rounded-full border-border/60 text-foreground hover:bg-secondary/60 px-7 h-12 text-sm font-semibold">
                  {t("View Deals", "\u0d9c\u0db1\u0dd4\u0daf\u0dd9\u0db1\u0dd4 \u0db6\u0dbd\u0db1\u0dca\u0db1")}
                </Button>
              </Link>
            </div>

            {/* Quick stats */}
            <div className="mt-10 flex items-center gap-6 sm:gap-8">
              {[
                { value: "2000+", label: t("Happy Customers", "\u0dc3\u0dad\u0dd4\u0da7\u0dd4 \u0db4\u0dcf\u0dbb\u0dd2\u0db7\u0ddd\u0d9c\u0dd2\u0d9a") },
                { value: "150+", label: t("Products", "\u0db1\u0dd2\u0dc2\u0dca\u0db4\u0dcf\u0daf\u0db1") },
                { value: "4.9", label: t("App Rating", "\u0d87\u0d9c\u0dba\u0dd3\u0db8") },
              ].map((stat) => (
                <div key={stat.value}>
                  <p className="text-xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Hero image grid */}
          <div className="relative">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-3">
                <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-lg shadow-foreground/5 bg-secondary/50 transition-all duration-500 hover:shadow-xl hover:shadow-primary/20 hover:scale-105 animate-in fade-in slide-in-from-bottom-8 duration-700" style={{ animationDelay: '0ms' }}>
                  <Image
                    src="/hero/hero-vegetables.jpg"
                    alt="Fresh vegetables"
                    fill
                    className="object-cover object-[50%_45%]"
                    sizes="(min-width: 1024px) 18rem, 45vw"
                    priority
                  />
                </div>
                <div className="relative aspect-square rounded-2xl overflow-hidden shadow-lg shadow-foreground/5 bg-secondary/50 transition-all duration-500 hover:shadow-xl hover:shadow-primary/20 hover:scale-105 animate-in fade-in slide-in-from-bottom-8 duration-700" style={{ animationDelay: '150ms' }}>
                  <Image
                    src="/hero/cat-spices.jpg"
                    alt="Spices"
                    fill
                    className="object-cover object-[50%_50%]"
                    sizes="(min-width: 1024px) 12rem, 45vw"
                  />
                </div>
              </div>
              <div className="space-y-3 pt-8">
                <div className="relative aspect-square rounded-2xl overflow-hidden shadow-lg shadow-foreground/5 bg-secondary/50 transition-all duration-500 hover:shadow-xl hover:shadow-primary/20 hover:scale-105 animate-in fade-in slide-in-from-bottom-8 duration-700" style={{ animationDelay: '100ms' }}>
                  <Image
                    src="/hero/cat-fruits.jpg"
                    alt="Fruits"
                    fill
                    className="object-cover object-[52%_60%]"
                    sizes="(min-width: 1024px) 12rem, 45vw"
                  />
                </div>
                <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-lg shadow-foreground/5 bg-secondary/50 transition-all duration-500 hover:shadow-xl hover:shadow-primary/20 hover:scale-105 animate-in fade-in slide-in-from-bottom-8 duration-700" style={{ animationDelay: '250ms' }}>
                  <Image
                    src="/hero/cat-leafy.jpg"
                    alt="Leafy vegetables"
                    fill
                    className="object-cover object-[50%_40%]"
                    sizes="(min-width: 1024px) 12rem, 45vw"
                  />
                </div>
              </div>
            </div>

            {/* Floating delivery info card */}
            <div className="absolute -left-4 bottom-16 z-10 hidden sm:flex items-center gap-3 rounded-2xl bg-card/95 backdrop-blur-sm border border-border/40 shadow-xl shadow-foreground/5 p-3.5 pr-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">{t("Delivery in 2hrs", "\u0db4\u0dd0\u0dba 2\u0db1\u0dca \u0db6\u0dd9\u0daf\u0dcf \u0dc4\u0dd0\u0dbb\u0dd3\u0db8")}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{t("Order before 2PM", "\u0db4.\u0dc0. 2\u0da7 \u0db4\u0dd9\u0dbb \u0d87\u0dab\u0dc0\u0dd4\u0db8\u0dca \u0d9a\u0dbb\u0db1\u0dca\u0db1")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trust strip */}
      <div className="border-y border-border/40 bg-card/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            {[
              {
                icon: Truck,
                title: t("Same-Day Delivery", "\u0d91\u0daf\u0dd2\u0db1\u0db8 \u0db6\u0dd9\u0daf\u0dcf\u0dc4\u0dd0\u0dbb\u0dd3\u0db8"),
                sub: t("Order before 2PM", "\u0db4.\u0dc0. 2\u0da7 \u0db4\u0dd9\u0dbb"),
                color: "bg-primary/8 text-primary",
              },
              {
                icon: ShieldCheck,
                title: t("Quality Guaranteed", "\u0dad\u0dad\u0dca\u0dad\u0dca\u0dc0\u0dba \u0dc3\u0dc4\u0dad\u0dd2\u0d9a\u0dba\u0dd2"),
                sub: t("100% fresh or refund", "100% \u0db1\u0dd0\u0dc0\u0dd4\u0db8\u0dca \u0db1\u0dd0\u0dad\u0dd2\u0db1\u0db8\u0dca \u0db8\u0dd4\u0daf\u0dbd\u0dca \u0d86\u0db4\u0dc3\u0dd4"),
                color: "bg-accent/8 text-accent",
              },
              {
                icon: Leaf,
                title: t("Organic Options", "\u0d9a\u0dcf\u0db6\u0db1\u0dd2\u0d9a \u0db1\u0dd2\u0dc2\u0dca\u0db4\u0dcf\u0daf\u0db1"),
                sub: t("From certified farms", "\u0dc3\u0dc4\u0dad\u0dd2\u0d9a \u0dbd\u0dad\u0dca \u0d9c\u0ddc\u0dc0\u0dd2\u0db4\u0dbd\u0dca \u0dc0\u0dbd\u0dd2\u0db1\u0dca"),
                color: "bg-green-500/8 text-green-600",
              },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl bg-card/80 border border-border/30 px-4 py-3.5">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color} flex-shrink-0`}>
                  <item.icon className="h-[18px] w-[18px]" />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-foreground">{item.title}</p>
                  <p className="text-[11px] text-muted-foreground">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
