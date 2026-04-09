/**
 * Providers Component Tests
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ReactNode } from 'react';

type ChildProps = { children: ReactNode };

// Mock all context providers
vi.mock('@/components/theme-provider', () => ({
    ThemeProvider: ({ children }: ChildProps) => <div data-testid="theme-provider">{children}</div>,
}));

vi.mock('@/app/context/LanguageContext', () => ({
    LanguageProvider: ({ children }: ChildProps) => <div data-testid="language-provider">{children}</div>,
}));

vi.mock('@/app/context/AuthContext', () => ({
    AuthProvider: ({ children }: ChildProps) => <div data-testid="auth-provider">{children}</div>,
}));

vi.mock('@/app/context/CartContext', () => ({
    CartProvider: ({ children }: ChildProps) => <div data-testid="cart-provider">{children}</div>,
}));

vi.mock('@/app/context/NotificationContext', () => ({
    NotificationProvider: ({ children }: ChildProps) => <div data-testid="notification-provider">{children}</div>,
}));

vi.mock('@/components/error-boundary', () => ({
    default: ({ children }: ChildProps) => <div data-testid="error-boundary">{children}</div>,
}));

vi.mock('@/components/ui/sonner', () => ({
    Toaster: () => <div data-testid="toaster" />,
}));

import { Providers } from '@/components/providers';

describe('Providers Component', () => {
    it('should render children wrapped in all providers', () => {
        render(
            <Providers>
                <div data-testid="child">Child Content</div>
            </Providers>
        );
        expect(screen.getByTestId('child')).toBeTruthy();
        expect(screen.getByTestId('error-boundary')).toBeTruthy();
        expect(screen.getByTestId('theme-provider')).toBeTruthy();
        expect(screen.getByTestId('language-provider')).toBeTruthy();
        expect(screen.getByTestId('auth-provider')).toBeTruthy();
        expect(screen.getByTestId('cart-provider')).toBeTruthy();
    });

    it('should include Toaster for notifications', () => {
        render(
            <Providers>
                <div>Test</div>
            </Providers>
        );
        expect(screen.getByTestId('toaster')).toBeTruthy();
    });
});
