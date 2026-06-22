'use client';

import { useEffect, useState } from 'react';
import { Package, Tag, ShoppingCart, Loader2, Check } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Combo, Product } from '@/app/types';
import { useLanguage } from '@/app/context/LanguageContext';
import { useAuth } from '@/app/context/AuthContext';
import { useCart } from '@/app/context/CartContext';
import api from '@/app/lib/api';
import { formatPrice, getProductEmoji } from '@/app/lib/utils';
import { cn } from '@/lib/utils';
import { animateAddToCart } from '@/lib/cart-fly-animation';
import { toast } from 'sonner';

export default function DealsPage() {
    const { t } = useLanguage();
    const { user, loading: authLoading } = useAuth();
    const { addItem } = useCart();
    const [combos, setCombos] = useState<Combo[]>([]);
    const [loading, setLoading] = useState(true);
    const [addedId, setAddedId] = useState<string | null>(null);

    useEffect(() => {
        const fetchCombos = async () => {
            try {
                const res = await api.get<Combo[]>('/combos');
                if (res.data) setCombos(res.data);
            } finally {
                setLoading(false);
            }
        };
        fetchCombos();
    }, []);

    const handleAddCombo = async (combo: Combo, e?: React.MouseEvent<HTMLButtonElement>) => {
        if (addedId === combo.id) return;

        if (authLoading) {
            toast.info('Checking your session. Please try again in a moment.');
            return;
        }

        if (!user) {
            toast.error('Please log in to add combo deals to your cart.');
            return;
        }

        const firstComboProduct = combo.itemsWithDetails?.find((item) => item.product)?.product;
        if (e?.currentTarget) {
            animateAddToCart({
                sourceElement: e.currentTarget,
                itemGlyph: firstComboProduct ? getProductEmoji(firstComboProduct.id) : "\u{1F4E6}",
            });
        }

        const comboItems: Array<{ product?: Product | null; productId?: string; quantity?: number; weight: string }> =
            combo.itemsWithDetails && combo.itemsWithDetails.length > 0
                ? combo.itemsWithDetails.map((item) => ({
                    product: item.product,
                    productId: item.productId,
                    quantity: item.quantity,
                    weight: item.weight,
                }))
                : (combo.items || []).map((item) => ({
                    productId: item.productId,
                    quantity: item.quantity,
                    weight: item.weight,
                }));

        if (comboItems.length === 0) {
            toast.error('This combo has no purchasable items right now.');
            return;
        }

        try {
            let addedCount = 0;

            for (const item of comboItems) {
                let product = item.product ?? null;
                const productId = product?.id || item.productId;

                if (!product && productId) {
                    const productRes = await api.products.getById(productId);
                    if (productRes.success && productRes.data) {
                        product = productRes.data;
                    }
                }

                if (!product) {
                    continue;
                }

                await addItem(product, item.quantity ?? 1, { weight: item.weight });
                addedCount += 1;
            }

            if (addedCount === 0) {
                toast.error('Combo products are currently unavailable.');
                return;
            }

            setAddedId(combo.id);
            setTimeout(() => setAddedId(null), 1200);
        } catch {
            toast.error('Failed to add combo items. Please try again.');
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-5xl px-4 py-8 pb-24">
            {/* Header */}
            <div className="mb-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-4 py-1.5 text-sm font-medium text-orange-700 mb-3">
                    <Tag className="h-4 w-4" />
                    {t('Special Offers', 'විශේෂ දීමනා')}
                </div>
                <h1 className="text-3xl font-bold text-foreground">
                    {t('Combo Deals & Bundles', 'කොම්බෝ ගනුදෙනු සහ බණ්ඩල්')}
                </h1>
                <p className="mt-1 text-muted-foreground">
                    {t('Save more with our curated vegetable bundles', 'අපගේ විශේෂ එළවළු බණ්ඩල් සමග ඉතිරි කරන්න')}
                </p>
            </div>

            {/* Combo Grid */}
            {combos.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                        <Package className="mb-4 h-12 w-12 text-muted-foreground" />
                        <p className="text-lg font-medium text-foreground">
                            {t('No deals available', 'දීමනා නොමැත')}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('Check back soon for exciting combo deals!', 'උද්යෝගිමත් කොම්බෝ ගනුදෙනු සඳහා ඉක්මනින් නැවත පරීක්ෂා කරන්න!')}
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-6 md:grid-cols-2">
                    {combos.map((combo) => {
                        const savings = combo.originalPrice - combo.comboPrice;
                        const discountPercent = combo.discount || Math.round((savings / combo.originalPrice) * 100);

                        return (
                            <Card
                                key={combo.id}
                                className={cn(
                                    'overflow-hidden transition-all duration-300 hover:shadow-lg',
                                    'group relative'
                                )}
                            >
                                {/* Image / Visual Header */}
                                <div className="relative h-48 bg-gradient-to-br from-amber-50 to-orange-100 flex items-center justify-center">
                                    <Package className="h-16 w-16 text-orange-300 transition-transform duration-300 group-hover:scale-110" />

                                    {/* Discount Badge */}
                                    <Badge
                                        className="absolute top-4 left-4 bg-red-500 hover:bg-red-500 text-white text-sm font-bold px-3 py-1"
                                    >
                                        {discountPercent}% OFF
                                    </Badge>
                                </div>

                                <CardContent className="p-6">
                                    {/* Combo Name */}
                                    <h3 className="text-xl font-bold text-foreground mb-2">
                                        {t(combo.name_en, combo.name_si)}
                                    </h3>

                                    {/* Description */}
                                    <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                                        {t(combo.description_en, combo.description_si)}
                                    </p>

                                    {/* Items as Tags */}
                                    {combo.itemsWithDetails && combo.itemsWithDetails.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mb-4">
                                            {combo.itemsWithDetails.map((item, idx) => (
                                                <Badge
                                                    key={idx}
                                                    variant="secondary"
                                                    className="rounded-full text-xs font-medium"
                                                >
                                                    {item.product
                                                        ? t(item.product.name_en, item.product.name_si)
                                                        : `Item ${idx + 1}`}
                                                    {' '}&middot; {item.weight}
                                                </Badge>
                                            ))}
                                        </div>
                                    )}

                                    <Separator className="my-4" />

                                    {/* Pricing */}
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-2xl font-bold text-primary">
                                                    {formatPrice(combo.comboPrice)}
                                                </span>
                                                <span className="text-base text-muted-foreground line-through">
                                                    {formatPrice(combo.originalPrice)}
                                                </span>
                                            </div>
                                            <p className="text-sm font-semibold text-green-600 mt-1">
                                                {t(
                                                    `You save ${formatPrice(savings)}!`,
                                                    `ඔබ ${formatPrice(savings)} ඉතිරි කරයි!`
                                                )}
                                            </p>
                                        </div>
                                        <Button 
                                            size="lg" 
                                            onClick={(e) => handleAddCombo(combo, e)}
                                            disabled={addedId === combo.id}
                                            className={cn(
                                                "gap-2 rounded-xl transition-all duration-300",
                                                addedId === combo.id ? "bg-green-500 hover:bg-green-600 text-white" : ""
                                            )}
                                        >
                                            {addedId === combo.id ? (
                                                <>
                                                    <Check className="h-4 w-4" />
                                                    {t('Added!', 'එකතුයි!')}
                                                </>
                                            ) : (
                                                <>
                                                    <ShoppingCart className="h-4 w-4" />
                                                    {t('Add to Cart', 'කරත්තයට')}
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
