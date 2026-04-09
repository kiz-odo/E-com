'use client';

/**
 * Offline fallback page.
 * Shown when the user has no internet connection and the page isn't cached.
 */
export default function OfflinePage() {
    return (
        <div className="container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📡</div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                You&apos;re Offline
            </h1>
            <p style={{ color: '#666', maxWidth: '400px', margin: '0 auto 2rem' }}>
                It looks like you&apos;ve lost your internet connection.
                Some features may not be available until you&apos;re back online.
            </p>
            <div style={{
                background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '0.75rem',
                padding: '1.5rem', maxWidth: '400px', margin: '0 auto 2rem',
            }}>
                <h3 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>💡 Available Offline:</h3>
                <ul style={{ textAlign: 'left', lineHeight: 2 }}>
                    <li>✅ Previously viewed products</li>
                    <li>✅ Saved cart items</li>
                    <li>✅ Cached category pages</li>
                    <li>❌ Placing new orders</li>
                    <li>❌ Real-time prices</li>
                </ul>
            </div>
            <button
                onClick={() => window.location.reload()}
                style={{
                    background: '#3a8a4f', color: 'white', border: 'none',
                    padding: '0.75rem 2rem', borderRadius: '0.5rem', cursor: 'pointer',
                    fontSize: '1rem', fontWeight: 600,
                }}
            >
                Try Again
            </button>
        </div>
    );
}
