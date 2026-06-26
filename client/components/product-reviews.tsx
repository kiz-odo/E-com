'use client';

import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import api from '@/app/lib/api';
import { Review } from '@/app/types';
import { useLanguage } from '@/app/context/LanguageContext';
import { useAuth } from '@/app/context/AuthContext';
import { Button } from '@/components/ui/button';

interface ProductReviewsProps {
    productId: string;
}

interface ReviewsResponse {
    reviews: Review[];
    averageRating: number;
    totalReviews: number;
}

function StarRow({ value, onChange, size = 18 }: { value: number; onChange?: (v: number) => void; size?: number }) {
    const interactive = typeof onChange === 'function';
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    disabled={!interactive}
                    onClick={() => onChange?.(star)}
                    className={interactive ? 'cursor-pointer' : 'cursor-default'}
                    aria-label={`${star} star`}
                >
                    <Star
                        size={size}
                        className={star <= value ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/40'}
                    />
                </button>
            ))}
        </div>
    );
}

export function ProductReviews({ productId }: ProductReviewsProps) {
    const { t } = useLanguage();
    const { user } = useAuth();
    const [data, setData] = useState<ReviewsResponse>({ reviews: [], averageRating: 0, totalReviews: 0 });
    const [loading, setLoading] = useState(true);

    // Form state
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const load = async () => {
        const res = await api.reviews.getByProduct(productId);
        const payload = (res as { data?: ReviewsResponse })?.data;
        if (payload) setData(payload);
        setLoading(false);
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [productId]);

    const submitReview = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage(null);
        try {
            const res = await api.reviews.create({ productId, rating, comment });
            if ((res as { success?: boolean })?.success === false) {
                setMessage({ type: 'error', text: (res as { message?: string }).message || t('Failed to submit review', 'සමාලෝචනය යැවීමට නොහැකි විය') });
            } else {
                setMessage({
                    type: 'success',
                    text: t('Review submitted — it will appear once approved.', 'සමාලෝචනය යවන ලදී — අනුමත වූ පසු දිස්වනු ඇත.'),
                });
                setComment('');
                setRating(5);
            }
        } catch {
            setMessage({ type: 'error', text: t('Failed to submit review', 'සමාලෝචනය යැවීමට නොහැකි විය') });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className="mt-12 border-t pt-8">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">{t('Reviews', 'සමාලෝචන')}</h2>
                {data.totalReviews > 0 && (
                    <div className="flex items-center gap-2">
                        <StarRow value={Math.round(data.averageRating)} />
                        <span className="text-sm text-muted-foreground">
                            {data.averageRating.toFixed(1)} ({data.totalReviews})
                        </span>
                    </div>
                )}
            </div>

            {/* Review list */}
            {loading ? (
                <p className="text-sm text-muted-foreground">{t('Loading reviews…', 'සමාලෝචන පූරණය වෙමින්…')}</p>
            ) : data.reviews.length === 0 ? (
                <p className="text-sm text-muted-foreground mb-8">
                    {t('No reviews yet. Be the first to review this product!', 'තවම සමාලෝචන නැත. පළමු සමාලෝචනය ඔබෙන්!')}
                </p>
            ) : (
                <div className="space-y-5 mb-10">
                    {data.reviews.map((r) => (
                        <div key={r.id} className="border-b pb-4 last:border-0">
                            <div className="flex items-center justify-between">
                                <span className="font-medium">{r.userName}</span>
                                <span className="text-xs text-muted-foreground">
                                    {new Date(r.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                            <StarRow value={r.rating} size={14} />
                            {r.comment && <p className="mt-2 text-sm text-muted-foreground">{r.comment}</p>}
                        </div>
                    ))}
                </div>
            )}

            {/* Submit form */}
            {user ? (
                <form onSubmit={submitReview} className="rounded-lg border p-5 max-w-xl">
                    <h3 className="font-semibold mb-3">{t('Write a Review', 'සමාලෝචනයක් ලියන්න')}</h3>
                    <div className="mb-3">
                        <label className="block text-sm text-muted-foreground mb-1">{t('Your rating', 'ඔබේ ශ්‍රේණිගත කිරීම')}</label>
                        <StarRow value={rating} onChange={setRating} size={24} />
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm text-muted-foreground mb-1">{t('Your review', 'ඔබේ සමාලෝචනය')}</label>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            rows={3}
                            maxLength={1000}
                            placeholder={t('Share your experience…', 'ඔබේ අත්දැකීම බෙදාගන්න…')}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                        />
                    </div>
                    {message && (
                        <p className={`mb-3 text-sm ${message.type === 'success' ? 'text-green-600' : 'text-destructive'}`}>
                            {message.text}
                        </p>
                    )}
                    <Button type="submit" disabled={submitting}>
                        {submitting ? t('Submitting…', 'යවමින්…') : t('Submit Review', 'සමාලෝචනය යවන්න')}
                    </Button>
                </form>
            ) : (
                <p className="text-sm text-muted-foreground">
                    {t('Please log in to write a review.', 'සමාලෝචනයක් ලිවීමට කරුණාකර පිවිසෙන්න.')}
                </p>
            )}
        </section>
    );
}

export default ProductReviews;
