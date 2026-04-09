'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';

/**
 * Smooth page transition wrapper.
 * Uses framer-motion for fade/slide transitions between pages.
 *
 * Install: npm install framer-motion
 * Wrap in layout.tsx: <PageTransition>{children}</PageTransition>
 */
export function PageTransition({ children }: { children: ReactNode }) {
    const pathname = usePathname();

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{
                    duration: 0.2,
                    ease: 'easeInOut',
                }}
            >
                {children}
            </motion.div>
        </AnimatePresence>
    );
}

/**
 * Fade-in animation for individual elements.
 * Use when elements load asynchronously (e.g., product cards).
 */
export function FadeIn({
    children,
    delay = 0,
    className = '',
}: {
    children: ReactNode;
    delay?: number;
    className?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay, ease: 'easeOut' }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

/**
 * Staggered children animation — for product grids, lists, etc.
 */
export function StaggerContainer({
    children,
    className = '',
    stagger = 0.05,
}: {
    children: ReactNode;
    className?: string;
    stagger?: number;
}) {
    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={{
                hidden: {},
                visible: {
                    transition: {
                        staggerChildren: stagger,
                    },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function StaggerItem({
    children,
    className = '',
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y: 20, scale: 0.97 },
                visible: { opacity: 1, y: 0, scale: 1 },
            }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

/**
 * Scale-in animation for modals, toasts, overlays.
 */
export function ScaleIn({
    children,
    className = '',
    isVisible = true,
}: {
    children: ReactNode;
    className?: string;
    isVisible?: boolean;
}) {
    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className={className}
                >
                    {children}
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/**
 * Slide-in from side animation — for drawers, sidebars, mobile menus.
 */
export function SlideIn({
    children,
    from = 'right',
    isVisible = true,
    className = '',
}: {
    children: ReactNode;
    from?: 'left' | 'right' | 'top' | 'bottom';
    isVisible?: boolean;
    className?: string;
}) {
    const axis = from === 'left' || from === 'right' ? 'x' : 'y';
    const offset = from === 'left' || from === 'top' ? -100 : 100;

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ [axis]: offset, opacity: 0 }}
                    animate={{ [axis]: 0, opacity: 1 }}
                    exit={{ [axis]: offset, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className={className}
                >
                    {children}
                </motion.div>
            )}
        </AnimatePresence>
    );
}
