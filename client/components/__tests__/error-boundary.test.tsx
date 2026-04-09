/**
 * ErrorBoundary Component Tests
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

import { ErrorBoundary } from '@/components/error-boundary';

// Component that throws an error for testing
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
    if (shouldThrow) throw new Error('Test error');
    return <div>No error</div>;
};

describe('ErrorBoundary Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Suppress console.error for expected error boundary logs
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    it('should render children when no error', () => {
        render(
            <ErrorBoundary>
                <div>Hello World</div>
            </ErrorBoundary>
        );
        expect(screen.getByText('Hello World')).toBeTruthy();
    });

    it('should show fallback UI when child throws', () => {
        render(
            <ErrorBoundary>
                <ThrowError shouldThrow={true} />
            </ErrorBoundary>
        );
        expect(screen.getByText(/something went wrong/i)).toBeTruthy();
    });

    it('should show custom fallback when provided', () => {
        render(
            <ErrorBoundary fallback={<div>Custom Error UI</div>}>
                <ThrowError shouldThrow={true} />
            </ErrorBoundary>
        );
        expect(screen.getByText('Custom Error UI')).toBeTruthy();
    });

    it('should show retry button in default fallback', () => {
        render(
            <ErrorBoundary>
                <ThrowError shouldThrow={true} />
            </ErrorBoundary>
        );
        const retryButton = screen.getByRole('button', { name: /try again/i });
        expect(retryButton).toBeTruthy();
    });
});
