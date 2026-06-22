"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  Search,
  ShoppingCart,
  Heart,
  Bell,
  User,
  Menu,
  X,
  LogOut,
  Package,
  Moon,
  Sun,
  Globe,
  ChevronDown,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { useAuth } from "@/app/context/AuthContext"
import { useCart } from "@/app/context/CartContext"
import { useLanguage } from "@/app/context/LanguageContext"
import { useNotifications } from "@/app/context/NotificationContext"

export default function Navbar() {
  const { user, logout } = useAuth()
  const { itemCount } = useCart()
  const { lang, setLang, t } = useLanguage()
  const { unreadCount } = useNotifications()
  const router = useRouter()
  const { theme, setTheme } = useTheme()

  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (search.trim()) {
      router.push(`/products?search=${encodeURIComponent(search.trim())}`)
      setSearch("")
      setSearchOpen(false)
    }
  }

  const navLinks = [
    { href: "/products", label: t("Products", "\u0DB1\u0DD2\u0DC2\u0DCA\u0DB4\u0DCF\u0DAF\u0DB1") },
    { href: "/categories", label: t("Categories", "\u0DC0\u0DBB\u0DCA\u0D9C") },
    { href: "/deals", label: t("Deals", "\u0D9C\u0DB1\u0DD4\u0DAF\u0DD9\u0DB1\u0DD4"), highlight: true },
    { href: "/recipes", label: t("Recipes", "\u0DC0\u0DA7\u0DCA\u0DA7\u0DDD\u0DBB\u0DD4") },
  ]

  const mobileNavLinks = [
    { href: "/", label: t("Home", "\u0DB8\u0DD4\u0DBD\u0DCA \u0DB4\u0DD2\u0DA7\u0DD4\u0DC0") },
    ...navLinks,
  ]

  const mobileSecondaryLinks = [
    { href: "/orders", label: t("My Orders", "\u0D87\u0DAB\u0DC0\u0DD4\u0DB8\u0DCA"), icon: Package },
    { href: "/wishlist", label: t("Wishlist", "\u0DB4\u0DCA\u200D\u0DBB\u0DD2\u0DBA\u0DAD\u0DB8"), icon: Heart },
    { href: "/notifications", label: t("Notifications", "\u0DAF\u0DD0\u0DB1\u0DD4\u0DB8\u0DCA\u0DAF\u0DD3\u0DB8\u0DCA"), icon: Bell },
    { href: "/account", label: t("Profile", "\u0D9C\u0DD2\u0DAB\u0DD4\u0DB8"), icon: User },
  ]

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-xl border-b border-border/50 shadow-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px]">
          {/* ---- Logo ---- */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative h-11 w-11 rounded-full overflow-hidden shadow-md shadow-primary/10 ring-2 ring-primary/10 transition-transform duration-300 group-hover:scale-105">
              <Image
                src="/logo.png"
                alt="Vegetable & Fruit Shop"
                fill
                sizes="44px"
                unoptimized
                className="object-cover"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-foreground leading-tight">
                Vegetable & Fruit Shop
              </span>
              <span className="text-[10px] font-medium text-primary tracking-wider uppercase leading-none mt-0.5">
                Fresh from farm to kitchen
              </span>
            </div>
          </Link>

          {/* ---- Centre navigation (desktop) ---- */}
          <nav className="hidden lg:flex items-center gap-1 bg-secondary/60 rounded-full px-2 py-1.5">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative px-5 py-2 text-sm font-medium rounded-full transition-all duration-200",
                  item.highlight
                    ? "text-accent-foreground bg-accent/10 hover:bg-accent/20 font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/80"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* ---- Right-side actions ---- */}
          <div className="flex items-center gap-0.5">
            {/* Search toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              onClick={() => setSearchOpen(!searchOpen)}
            >
              <Search className="h-[18px] w-[18px]" />
              <span className="sr-only">{t("Search", "\u0DC3\u0DDD\u0DBA\u0DB1\u0DCA\u0DB1")}</span>
            </Button>

            {/* Language toggle */}
            <button
              onClick={() => setLang(lang === "en" ? "si" : "en")}
              className={cn(
                "hidden sm:flex h-9 items-center gap-1.5 rounded-full px-2.5",
                "text-[11px] font-semibold text-muted-foreground",
                "hover:text-foreground hover:bg-secondary/60 transition-all"
              )}
            >
              <Globe className="h-3.5 w-3.5" />
              {lang === "en" ? "\u0DC3\u0DD2" : "EN"}
            </button>

            {/* Dark mode toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:inline-flex h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <Sun className="h-[18px] w-[18px] rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-[18px] w-[18px] rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
              <span className="sr-only">
                {t("Toggle theme", "\u0DAD\u0DD3\u0DB8\u0DBA \u0DB8\u0DCF\u0DBB\u0DD4 \u0D9A\u0DBB\u0DB1\u0DCA\u0DB1")}
              </span>
            </Button>

            {/* Wishlist */}
            {user && (
              <Link href="/wishlist" className="hidden sm:block">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                >
                  <Heart className="h-[18px] w-[18px]" />
                  <span className="sr-only">{t("Wishlist", "\u0DB4\u0DCA\u200D\u0DBB\u0DD2\u0DBA\u0DAD\u0DB8")}</span>
                </Button>
              </Link>
            )}

            {/* Notification bell */}
            {user && (
              <Link href="/notifications" className="hidden sm:block relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unreadCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px] leading-none flex items-center justify-center rounded-full"
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </Badge>
                  )}
                  <span className="sr-only">
                    {t("Notifications", "\u0DAF\u0DD0\u0DB1\u0DD4\u0DB8\u0DCA\u0DAF\u0DD3\u0DB8\u0DCA")}
                  </span>
                </Button>
              </Link>
            )}

            {/* User dropdown / Login */}
            {user ? (
              <div className="hidden sm:block">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="h-9 rounded-full px-2.5 text-muted-foreground hover:text-foreground hover:bg-secondary/60 gap-1.5"
                    >
                      <User className="h-[18px] w-[18px]" />
                      <span className="text-[13px] font-medium max-w-[80px] truncate">
                        {(user.name || "User").split(" ")[0]}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                    </Button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-medium leading-none">
                          {user.name || "User"}
                        </p>
                        <p className="text-xs leading-none text-muted-foreground">
                          {user.email || ""}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem asChild>
                        <Link href="/account" className="cursor-pointer">
                          <User className="mr-2 h-4 w-4" />
                          {t("Profile", "\u0D9C\u0DD2\u0DAB\u0DD4\u0DB8")}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/orders" className="cursor-pointer">
                          <Package className="mr-2 h-4 w-4" />
                          {t("My Orders", "\u0D85\u0DAB\u0DC0\u0DD4\u0DB8\u0DCA")}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/wishlist" className="cursor-pointer">
                          <Heart className="mr-2 h-4 w-4" />
                          {t("Wishlist", "\u0DB4\u0DCA\u200D\u0DBB\u0DD2\u0DBA\u0DAD\u0DB8")}
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      className="cursor-pointer"
                      onClick={() => logout()}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      {t("Logout", "\u0DB4\u0DD2\u0DA7\u0DC0\u0DD3\u0DB8")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <Link href="/login" className="hidden sm:block">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                >
                  <User className="h-[18px] w-[18px]" />
                  <span className="sr-only">{t("Login", "\u0DB4\u0DD2\u0DC0\u0DD2\u0DC3\u0DD9\u0DB1\u0DCA\u0DB1")}</span>
                </Button>
              </Link>
            )}

            {/* Cart */}
            <Link href="/cart" className="relative ml-1">
              <div
                data-cart-target="navbar"
                className="flex h-9 items-center gap-1.5 rounded-full bg-foreground/5 px-3 hover:bg-foreground/10 transition-colors"
              >
                <ShoppingCart className="h-[16px] w-[16px] text-foreground" />
                {itemCount > 0 && (
                  <Badge
                    variant="default"
                    className="h-5 min-w-5 px-1.5 text-[11px] leading-none flex items-center justify-center rounded-full"
                  >
                    {itemCount}
                  </Badge>
                )}
              </div>
            </Link>

            {/* ---- Mobile menu trigger ---- */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full lg:hidden text-muted-foreground hover:text-foreground ml-0.5"
                >
                  <Menu className="h-[18px] w-[18px]" />
                  <span className="sr-only">{t("Menu", "\u0DB8\u0DD9\u0DB1\u0DD4\u0DC0")}</span>
                </Button>
              </SheetTrigger>

              <SheetContent
                side="right"
                className="w-80 bg-background border-border/40 p-0"
              >
                {/* Sheet header with logo */}
                <SheetHeader className="p-6 pb-4 border-b border-border/40">
                  <SheetTitle className="flex items-center gap-3">
                    <div className="relative h-11 w-11 rounded-full overflow-hidden shadow-md shadow-primary/10 ring-2 ring-primary/10">
                      <Image
                        src="/logo.png"
                        alt="Vegetable & Fruit Shop"
                        fill
                        sizes="44px"
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-col items-start">
                      <span className="text-base font-bold text-foreground">
                        Vegetable & Fruit Shop
                      </span>
                      <span className="text-[10px] font-medium text-primary tracking-wider uppercase">
                        Fresh from farm to kitchen
                      </span>
                    </div>
                  </SheetTitle>
                </SheetHeader>

                {/* Sheet body */}
                <nav className="flex-1 overflow-auto p-4">
                  {/* Search in mobile */}
                  <form onSubmit={handleSearch} className="mb-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <input
                        type="text"
                        placeholder={t(
                          "Search vegetables, fruits...",
                          "\u0D91\u0DC5\u0DC0\u0DC5\u0DD4, \u0DB4\u0DC5\u0DAD\u0DD4\u0DBB\u0DD4 \u0DC3\u0DDD\u0DBA\u0DB1\u0DCA\u0DB1..."
                        )}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className={cn(
                          "w-full rounded-xl border border-border/60 bg-secondary/40",
                          "py-2.5 pl-10 pr-4 text-sm text-foreground",
                          "placeholder:text-muted-foreground/60",
                          "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30",
                          "transition-all"
                        )}
                      />
                    </div>
                  </form>

                  {/* Primary nav links */}
                  <div className="space-y-0.5">
                    {mobileNavLinks.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center px-3 py-2.5 text-sm text-foreground/80 hover:text-foreground hover:bg-secondary/60 rounded-xl transition-all"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>

                  {/* Divider */}
                  <div className="my-4 h-px bg-border/40" />

                  {/* Secondary links (account-related) */}
                  {user && (
                    <div className="space-y-0.5">
                      {mobileSecondaryLinks.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm text-foreground/80 hover:text-foreground hover:bg-secondary/60 rounded-xl transition-all"
                        >
                          <item.icon className="h-4 w-4" />
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </nav>

                {/* Sheet footer */}
                <div className="p-4 border-t border-border/40 space-y-2">
                  {/* Dark mode toggle (mobile) */}
                  <button
                    onClick={() =>
                      setTheme(theme === "dark" ? "light" : "dark")
                    }
                    className="flex items-center justify-center gap-2 w-full px-3 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60 rounded-xl transition-all"
                  >
                    {theme === "dark" ? (
                      <Sun className="h-4 w-4" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                    {theme === "dark"
                      ? t("Light Mode", "\u0D85\u0DBD\u0DDD\u0D9A \u0DB8\u0DDD\u0DA9\u0DBA")
                      : t("Dark Mode", "\u0D85\u0DB3\u0DD4\u0DBB\u0DD4 \u0DB8\u0DDD\u0DA9\u0DBA")}
                  </button>

                  {/* Language toggle (mobile) */}
                  <button
                    onClick={() => setLang(lang === "en" ? "si" : "en")}
                    className="flex items-center justify-center gap-2 w-full px-3 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60 rounded-xl transition-all"
                  >
                    <Globe className="h-4 w-4" />
                    {lang === "en" ? "\u0DC3\u0DD2\u0D82\u0DC4\u0DBD" : "English"}
                  </button>

                  {/* Login / Logout (mobile) */}
                  {user ? (
                    <button
                      onClick={() => {
                        logout()
                        setMobileOpen(false)
                      }}
                      className="flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      {t("Logout", "\u0DB4\u0DD2\u0DA7\u0DC0\u0DD3\u0DB8")}
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center w-full px-4 py-2.5 text-sm font-semibold bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors"
                    >
                      {t("Login / Register", "\u0DB4\u0DD2\u0DC0\u0DD2\u0DC3\u0DD9\u0DB1\u0DCA\u0DB1")}
                    </Link>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* ---- Expandable search bar (desktop) ---- */}
        {searchOpen && (
          <div className="pb-4 animate-in slide-in-from-top-2 duration-200">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder={t(
                  "Search vegetables, fruits, spices...",
                  "\u0D91\u0DC5\u0DC0\u0DC5\u0DD4, \u0DB4\u0DC5\u0DAD\u0DD4\u0DBB\u0DD4, \u0D9A\u0DD4\u0DC5\u0DD4\u0DB6\u0DA9\u0DD4 \u0DC3\u0DDD\u0DBA\u0DB1\u0DCA\u0DB1..."
                )}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={cn(
                  "w-full rounded-2xl border border-border/60 bg-secondary/40",
                  "py-3 pl-11 pr-11 text-sm text-foreground",
                  "placeholder:text-muted-foreground/60",
                  "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30",
                  "transition-all"
                )}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </header>
  )
}
