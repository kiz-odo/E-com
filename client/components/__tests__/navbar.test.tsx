/**
 * Navbar Component Tests
 * Tests for navigation rendering, links, and responsive behavior.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AnchorHTMLAttributes, ReactNode } from 'react';

type LinkMockProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
    children: ReactNode;
    href: string;
};


// Mock Next.js modules
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
    usePathname: () => '/',
}));

vi.mock('next/link', () => ({
    default: ({ children, href, ...props }: LinkMockProps) => <a href={href} {...props}>{children}</a>,
}));

// Mock contexts
vi.mock('@/app/context/AuthContext', () => ({
    useAuth: () => ({
        user: null,
        loading: false,
        login: vi.fn(),
        logout: vi.fn(),
    }),
}));

vi.mock('@/app/context/CartContext', () => ({
    useCart: () => ({
        items: [],
        itemCount: 0,
    }),
}));

vi.mock('@/app/context/LanguageContext', () => ({
    useLanguage: () => ({
        language: 'en',
        setLanguage: vi.fn(),
        t: (en: string) => en,
    }),
}));

vi.mock('@/app/context/NotificationContext', () => ({
    useNotifications: () => ({
        unreadCount: 0,
    }),
}));

import Navbar from '@/components/navbar';

describe('Navbar Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should render without crashing', () => {
        render(<Navbar />);
        expect(document.querySelector('nav')).toBeTruthy();
    });

    it('should display navigation links', () => {
        render(<Navbar />);
        expect(document.querySelector('a[href="/"]')).toBeTruthy();
        expect(document.querySelector('a[href="/products"]')).toBeTruthy();
        expect(document.querySelector('a[href="/cart"]')).toBeTruthy();
    });

    it('should show login link when user is not authenticated', () => {
        render(<Navbar />);
        const loginLink = screen.queryByText(/login|sign in/i);
        // Login link or button should exist for unauthenticated users
        expect(loginLink || screen.queryByRole('link', { name: /login/i })).toBeTruthy();
    });
});
