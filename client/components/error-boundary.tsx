'use client';

import React, { Component, type ReactNode } from 'react';
import { reportClientError } from '@/app/lib/error-telemetry';

interface ErrorBoundaryProps {
    children: ReactNode;
    fallback?: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
}

/**
 * React Error Boundary component.
 * Catches JavaScript errors in child components and displays a fallback UI
 * instead of crashing the entire application.
 * 
 * Usage:
 *   <ErrorBoundary>
 *     <YourComponent />
 *   </ErrorBoundary>
 * 
 *   <ErrorBoundary fallback={<CustomErrorUI />}>
 *     <YourComponent />
 *   </ErrorBoundary>
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
        // Keep local console diagnostics for developer visibility.
        console.error('[ErrorBoundary] Caught error:', error, errorInfo);

        reportClientError(error, {
            source: 'error-boundary',
            componentStack: errorInfo.componentStack || undefined,
        });
    }

    handleRetry = (): void => {
        this.setState({ hasError: false, error: null });
    };

    render(): ReactNode {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: '300px',
                        padding: '2rem',
                        textAlign: 'center',
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                    }}
                >
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.5rem', color: '#1a1a1a' }}>
                        Something went wrong
                    </h2>
                    <p style={{ color: '#666', marginBottom: '1.5rem', maxWidth: '400px' }}>
                        We encountered an unexpected error. Please try again or refresh the page.
                    </p>
                    {process.env.NODE_ENV !== 'production' && this.state.error && (
                        <details
                            style={{
                                marginBottom: '1rem',
                                padding: '1rem',
                                backgroundColor: '#fef2f2',
                                borderRadius: '0.5rem',
                                border: '1px solid #fecaca',
                                maxWidth: '500px',
                                width: '100%',
                                textAlign: 'left',
                            }}
                        >
                            <summary style={{ cursor: 'pointer', fontWeight: 500, color: '#dc2626' }}>
                                Error Details (dev only)
                            </summary>
                            <pre
                                style={{
                                    marginTop: '0.5rem',
                                    fontSize: '0.75rem',
                                    whiteSpace: 'pre-wrap',
                                    wordBreak: 'break-word',
                                    color: '#991b1b',
                                }}
                            >
                                {this.state.error.message}
                                {'\n\n'}
                                {this.state.error.stack}
                            </pre>
                        </details>
                    )}
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button
                            onClick={this.handleRetry}
                            style={{
                                padding: '0.625rem 1.5rem',
                                backgroundColor: '#16a34a',
                                color: 'white',
                                border: 'none',
                                borderRadius: '0.5rem',
                                fontSize: '0.875rem',
                                fontWeight: 500,
                                cursor: 'pointer',
                                transition: 'background-color 0.2s',
                            }}
                            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#15803d')}
                            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#16a34a')}
                        >
                            Try Again
                        </button>
                        <button
                            onClick={() => window.location.reload()}
                            style={{
                                padding: '0.625rem 1.5rem',
                                backgroundColor: 'transparent',
                                color: '#374151',
                                border: '1px solid #d1d5db',
                                borderRadius: '0.5rem',
                                fontSize: '0.875rem',
                                fontWeight: 500,
                                cursor: 'pointer',
                                transition: 'background-color 0.2s',
                            }}
                            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                        >
                            Refresh Page
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
