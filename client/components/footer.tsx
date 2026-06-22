"use client"

import Link from "next/link"
import Image from "next/image"
import { Phone, Mail, MapPin, ArrowUpRight, Truck } from "lucide-react"
import { useLanguage } from "@/app/context/LanguageContext"
import { cn } from "@/lib/utils"

export default function Footer() {
  const { t } = useLanguage()

  const shopLinks = [
    { href: "/products", label: t("All Products", "සියලු නිෂ්පාදන") },
    { href: "/categories", label: t("Categories", "වර්ග") },
    { href: "/combos", label: t("Combo Deals", "කෝම්බෝ ගනුදෙනු") },
    { href: "/recipes", label: t("Recipes", "වට්ටෝරු") },
  ]

  const accountLinks = [
    { href: "/profile", label: t("My Profile", "මගේ පැතිකඩ") },
    { href: "/orders", label: t("My Orders", "මගේ ඇණවුම්") },
    { href: "/wishlist", label: t("Wishlist", "ප්‍රියතම") },
  ]

  const deliveryAreas = [
    t("Colombo", "කොළඹ"),
    t("Dehiwala-Mount Lavinia", "දෙහිවල-ගල්කිස්ස"),
    t("Nugegoda", "නුගේගොඩ"),
  ]

  return (
    <footer className={cn("bg-muted/60 text-foreground dark:bg-background")}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid gap-10 sm:gap-8 md:grid-cols-12">
          {/* Brand & Company Info */}
          <div className="md:col-span-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="relative h-11 w-11 rounded-full overflow-hidden shadow-md shadow-primary/10 ring-2 ring-primary/10 bg-white">
                <Image
                  src="/logo.png"
                  alt="Vegetable & Fruit Shop"
                  fill
                  sizes="44px"
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold text-foreground leading-tight">
                  Vegetable & Fruit Shop
                </span>
                <span className="text-[10px] font-medium text-primary tracking-wider uppercase leading-none mt-0.5">
                  Fresh from farm to kitchen
                </span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              {t(
                "Fresh vegetables, fruits, and spices delivered from local farms to your doorstep. Quality you can taste.",
                "ප්‍රාදේශීය ගොවිපල් වලින් නැවුම් එළවළු, පළතුරු සහ කුළුබඩු ඔබේ දොරකඩටම. ඔබට රසවිඳිය හැකි තත්ත්වය."
              )}
            </p>
            {/* Contact Details */}
            <ul className="mt-5 space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5 text-muted-foreground">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                +94 77 123 4567
              </li>
              <li className="flex items-center gap-2.5 text-muted-foreground">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                info@greenbasket.lk
              </li>
              <li className="flex items-start gap-2.5 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                {t("Colombo 07, Sri Lanka", "කොළඹ 07, ශ්‍රී ලංකාව")}
              </li>
            </ul>
          </div>

          {/* Shop Links */}
          <div className="md:col-span-2">
            <h4
              className={cn(
                "text-[11px] font-bold tracking-[0.2em] uppercase",
                "text-muted-foreground/80 mb-4"
              )}
            >
              {t("Shop", "සාප්පු")}
            </h4>
            <ul className="space-y-2.5 text-sm">
              {shopLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "text-muted-foreground hover:text-foreground",
                      "transition-colors inline-flex items-center gap-1 group"
                    )}
                  >
                    {item.label}
                    <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account Links */}
          <div className="md:col-span-2">
            <h4
              className={cn(
                "text-[11px] font-bold tracking-[0.2em] uppercase",
                "text-muted-foreground/80 mb-4"
              )}
            >
              {t("Account", "ගිණුම")}
            </h4>
            <ul className="space-y-2.5 text-sm">
              {accountLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "text-muted-foreground hover:text-foreground",
                      "transition-colors inline-flex items-center gap-1 group"
                    )}
                  >
                    {item.label}
                    <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Delivery Areas & Email Subscription */}
          <div className="md:col-span-4">
            {/* Delivery Areas */}
            <h4
              className={cn(
                "text-[11px] font-bold tracking-[0.2em] uppercase",
                "text-muted-foreground/80 mb-4"
              )}
            >
              {t("Delivery Areas", "බෙදාහැරීමේ ප්‍රදේශ")}
            </h4>
            <ul className="space-y-2.5 text-sm mb-8">
              {deliveryAreas.map((area) => (
                <li
                  key={area}
                  className="flex items-center gap-2.5 text-muted-foreground"
                >
                  <Truck className="h-3.5 w-3.5 shrink-0" />
                  {area}
                </li>
              ))}
            </ul>

            {/* Email Subscription */}
            <h4
              className={cn(
                "text-[11px] font-bold tracking-[0.2em] uppercase",
                "text-muted-foreground/80 mb-4"
              )}
            >
              {t("Stay Fresh", "නැවුම්ව ඉන්න")}
            </h4>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              {t(
                "Get exclusive deals and fresh picks delivered to your inbox every week.",
                "සතිපතා සුවිශේෂ ගනුදෙනු සහ නැවුම් තේරීම් ඔබේ inbox එකට."
              )}
            </p>
            <div className="flex gap-2">
              <input
                id="footer-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder={t("Your email", "ඔබේ ඊමේල්")}
                className={cn(
                  "flex-1 rounded-full border border-border/60 bg-background/70 dark:bg-secondary/40",
                  "px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground",
                  "focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40"
                )}
              />
              <button
                className={cn(
                  "rounded-full bg-primary text-primary-foreground",
                  "px-5 py-2.5 text-sm font-semibold",
                  "hover:bg-primary/90 transition-colors",
                  "shadow-sm shadow-primary/20"
                )}
              >
                {t("Join", "එකතු වන්න")}
              </button>
            </div>
          </div>
        </div>

        {/* Copyright & Bottom Links */}
        <div
          className={cn(
            "mt-12 pt-6 border-t border-border/60",
            "flex flex-col sm:flex-row items-center justify-between gap-4"
          )}
        >
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Vegetable & Fruit Shop.{" "}
            {t("All rights reserved.", "සියලුම හිමිකම් ඇවිරිණි.")}
          </p>
          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <Link
              href="/privacy"
              className="hover:text-foreground transition-colors"
            >
              {t("Privacy", "පෞද්ගලිකත්වය")}
            </Link>
            <Link
              href="/terms"
              className="hover:text-foreground transition-colors"
            >
              {t("Terms", "නියමයන්")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
