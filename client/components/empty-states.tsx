'use client';

import { ShoppingCart, Package, Heart, Bell, Search, MapPin, Receipt, Truck } from 'lucide-react';
import Link from 'next/link';

interface EmptyStateProps {
    icon?: React.ReactNode;
    title_en: string;
    title_si: string;
    description_en: string;
    description_si: string;
    actionLabel?: string;
    actionHref?: string;
    children?: React.ReactNode;
}

/**
 * Reusable bilingual empty state component.
 */
export function EmptyState({
    icon,
    title_en,
    title_si,
    description_en,
    description_si,
    actionLabel,
    actionHref,
    children,
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="mb-4 text-muted-foreground">
                {icon || <Package className="h-16 w-16 mx-auto" strokeWidth={1} />}
            </div>
            <h3 className="text-lg font-semibold mb-1">{title_en}</h3>
            <p className="text-sm text-muted-foreground mb-2">{title_si}</p>
            <p className="text-sm text-muted-foreground max-w-sm mb-6">{description_en}</p>
            <p className="text-sm text-muted-foreground/90 max-w-sm mb-6">{description_si}</p>
            {actionLabel && actionHref && (
                <Link
                    href={actionHref}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                    {actionLabel}
                </Link>
            )}
            {children}
        </div>
    );
}

// ─── Pre-built empty states for common pages ─────────────────────────

export function EmptyCart() {
    return (
        <EmptyState
            icon={<ShoppingCart className="h-16 w-16 mx-auto" strokeWidth={1} />}
            title_en="Your cart is empty"
            title_si="ඔබේ කරත්තය හිස්ය"
            description_en="Browse our fresh vegetables and add items to your cart"
            description_si="අපගේ නැවුම් එළවළු බලා ඔබේ කරත්තයට එකතු කරන්න"
            actionLabel="Browse Products"
            actionHref="/products"
        />
    );
}

export function EmptyWishlist() {
    return (
        <EmptyState
            icon={<Heart className="h-16 w-16 mx-auto" strokeWidth={1} />}
            title_en="Your wishlist is empty"
            title_si="ඔබේ පැතුම් ලැයිස්තුව හිස්ය"
            description_en="Save your favorite vegetables here for easy access"
            description_si="ඔබේ ප්‍රිය එළවළු පහසුවෙන් ප්‍රවේශ වීමට මෙහි සුරකින්න"
            actionLabel="Explore Products"
            actionHref="/products"
        />
    );
}

export function EmptyOrders() {
    return (
        <EmptyState
            icon={<Receipt className="h-16 w-16 mx-auto" strokeWidth={1} />}
            title_en="No orders yet"
            title_si="තවම ඇණවුම් නැත"
            description_en="Start shopping and your orders will appear here"
            description_si="මිලදී ගැනීම ආරම්භ කරන්න, ඔබේ ඇණවුම් මෙහි පෙන්වනු ඇත"
            actionLabel="Start Shopping"
            actionHref="/products"
        />
    );
}

export function EmptyNotifications() {
    return (
        <EmptyState
            icon={<Bell className="h-16 w-16 mx-auto" strokeWidth={1} />}
            title_en="No notifications"
            title_si="දැනුම්දීම් නැත"
            description_en="You're all caught up! New notifications will appear here."
            description_si="ඔබ සියල්ල බලා ඇත! නව දැනුම්දීම් මෙහි පෙන්වනු ඇත."
        />
    );
}

export function EmptySearchResults({ query }: { query: string }) {
    return (
        <EmptyState
            icon={<Search className="h-16 w-16 mx-auto" strokeWidth={1} />}
            title_en={`No results for "${query}"`}
            title_si={`"${query}" සඳහා ප්‍රතිඵල නැත`}
            description_en="Try different keywords or browse our categories"
            description_si="වෙනත් මූල පද උත්සාහ කරන්න හෝ අපගේ ප්‍රවර්ග බලන්න"
            actionLabel="Browse Categories"
            actionHref="/categories"
        />
    );
}

export function EmptyDeliveryAreas() {
    return (
        <EmptyState
            icon={<MapPin className="h-16 w-16 mx-auto" strokeWidth={1} />}
            title_en="No delivery areas configured"
            title_si="බෙදාහැරීමේ ප්‍රදේශ වින්‍යාස කර නැත"
            description_en="Add delivery areas to start accepting orders."
            description_si="ඇණවුම් පිළිගැනීම ආරම්භ කිරීමට බෙදාහැරීමේ ප්‍රදේශ එකතු කරන්න."
        />
    );
}

export function EmptyStates({ message }: { message?: string }) {
    return (
        <EmptyState
            title_en="Nothing here yet"
            title_si="තවම මෙහි කිසිවක් නැත"
            description_en={message || "Try changing your filters or search query."}
            description_si="කරුණාකර ෆිල්ටර් හෝ සෙවුම් පද වෙනස් කර බලන්න."
        />
    );
}

export function EmptyDriverDeliveries() {
    return (
        <EmptyState
            icon={<Truck className="h-16 w-16 mx-auto" strokeWidth={1} />}
            title_en="No deliveries assigned"
            title_si="බෙදාහැරීම් පවරා නැත"
            description_en="New delivery assignments will appear here."
            description_si="නව බෙදාහැරීම් පැවරීම් මෙහි පෙන්වනු ඇත."
        />
    );
}
