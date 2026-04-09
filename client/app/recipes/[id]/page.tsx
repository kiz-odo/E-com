'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Clock, Users, ChefHat, ShoppingBasket } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Recipe, Product } from '@/app/types';
import { useLanguage } from '@/app/context/LanguageContext';
import api from '@/app/lib/api';
import { cn } from '@/lib/utils';

/* The API may return an optional difficulty field not yet in the shared type */
interface RecipeDetail extends Recipe {
    difficulty?: 'Easy' | 'Medium' | 'Hard';
}

const difficultyConfig: Record<string, { label_si: string; variant: 'default' | 'secondary' | 'destructive' }> = {
    Easy: { label_si: 'පහසු', variant: 'secondary' },
    Medium: { label_si: 'මධ්‍යම', variant: 'default' },
    Hard: { label_si: 'අමාරු', variant: 'destructive' },
};

export default function RecipeDetailPage() {
    const { t, lang } = useLanguage();
    const params = useParams();
    const router = useRouter();
    const id = params.id as string;

    const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
    const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [checkedIngredients, setCheckedIngredients] = useState<Set<number>>(new Set());

    /* ---- Fetch recipe -------------------------------------------------- */
    useEffect(() => {
        setLoading(true);
        api.get<RecipeDetail>(`/recipes/${id}`)
            .then((res) => {
                if (res.data) {
                    setRecipe(res.data);
                    return res.data;
                }
                return null;
            })
            .then((data) => {
                if (data && data.relatedProducts.length > 0) {
                    return Promise.all(
                        data.relatedProducts.map((pid) =>
                            api.get<Product>(`/products/${pid}`).then((r) => r.data ?? null)
                        )
                    );
                }
                return [];
            })
            .then((products) => {
                setRelatedProducts((products ?? []).filter(Boolean) as Product[]);
            })
            .finally(() => setLoading(false));
    }, [id]);

    /* ---- Ingredient toggle --------------------------------------------- */
    const toggleIngredient = (index: number) => {
        setCheckedIngredients((prev) => {
            const next = new Set(prev);
            if (next.has(index)) {
                next.delete(index);
            } else {
                next.add(index);
            }
            return next;
        });
    };

    /* ---- Loading state ------------------------------------------------- */
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-pulse flex flex-col items-center gap-4">
                    <ChefHat className="h-12 w-12 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                        {t('Loading recipe...', 'වට්ටෝරුව පූරණය වෙමින්...')}
                    </p>
                </div>
            </div>
        );
    }

    /* ---- Not found state ----------------------------------------------- */
    if (!recipe) {
        return (
            <div className="container mx-auto max-w-4xl px-4 py-20 text-center">
                <ChefHat className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-foreground">
                    {t('Recipe not found', 'වට්ටෝරුව හමු නොවීය')}
                </h1>
                <p className="text-muted-foreground mt-2">
                    {t(
                        'The recipe you are looking for does not exist.',
                        'ඔබ සොයන වට්ටෝරුව නොපවතී.'
                    )}
                </p>
                <Button
                    className="mt-6 rounded-xl"
                    onClick={() => router.push('/recipes')}
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t('Back to Recipes', 'වට්ටෝරු වෙත ආපසු')}
                </Button>
            </div>
        );
    }

    /* ---- Derive localised steps ---------------------------------------- */
    const steps = lang === 'si' ? recipe.steps_si : recipe.steps_en;
    const diffCfg = recipe.difficulty ? difficultyConfig[recipe.difficulty] : null;

    /* ---- Render -------------------------------------------------------- */
    return (
        <div className="container mx-auto max-w-4xl px-4 py-8 pb-24">
            {/* Back button */}
            <Button
                variant="ghost"
                size="sm"
                className="mb-6 -ml-2 gap-1.5 text-primary hover:text-primary/80"
                onClick={() => router.push('/recipes')}
            >
                <ArrowLeft className="h-4 w-4" />
                {t('Back to Recipes', 'වට්ටෝරු වෙත ආපසු')}
            </Button>

            {/* ── Header Card ─────────────────────────────────────────── */}
            <Card className="overflow-hidden border-0 shadow-lg">
                {/* Emoji hero */}
                <div className="relative h-56 sm:h-64 bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-950/30 dark:to-amber-900/20 flex items-center justify-center">
                    <span className="text-8xl sm:text-9xl select-none drop-shadow-sm">
                        {recipe.image || '\uD83C\uDF73'}
                    </span>

                    {/* Difficulty badge */}
                    {diffCfg && recipe.difficulty && (
                        <div className="absolute top-4 right-4">
                            <Badge variant={diffCfg.variant} className="text-xs px-3 py-1">
                                {t(recipe.difficulty, diffCfg.label_si)}
                            </Badge>
                        </div>
                    )}
                </div>

                <CardContent className="p-6 sm:p-8">
                    {/* Title */}
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">
                        {t(recipe.title_en, recipe.title_si)}
                    </h1>

                    {/* Bilingual subtitle */}
                    {lang === 'en' && recipe.title_si && (
                        <p className="text-sm text-muted-foreground mt-1">{recipe.title_si}</p>
                    )}
                    {lang === 'si' && recipe.title_en && (
                        <p className="text-sm text-muted-foreground mt-1">{recipe.title_en}</p>
                    )}

                    {/* Meta pills */}
                    <div className="flex flex-wrap gap-3 mt-5">
                        <div className="inline-flex items-center gap-2 rounded-xl bg-muted px-4 py-2">
                            <Clock className="h-4 w-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">
                                {recipe.cookingTime}
                            </span>
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-xl bg-muted px-4 py-2">
                            <Users className="h-4 w-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">
                                {recipe.servings} {t('servings', 'වේල')}
                            </span>
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-xl bg-muted px-4 py-2">
                            <ShoppingBasket className="h-4 w-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">
                                {recipe.ingredients.length} {t('ingredients', 'අමුද්\u200Dරව්\u200Dය')}
                            </span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* ── Content grid ────────────────────────────────────────── */}
            <div className="grid gap-8 lg:grid-cols-3 mt-8">
                {/* ── Ingredients (sidebar) ─────────────────────────────── */}
                <div className="lg:col-span-1">
                    <Card className="sticky top-24">
                        <CardContent className="p-6">
                            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                <span>{'\uD83E\uDD58'}</span>
                                {t('Ingredients', 'අමුද්\u200Dරව්\u200Dය')}
                            </h2>
                            <p className="text-xs text-muted-foreground mt-1 mb-4">
                                {t('Tap to check off items', 'අයිතම ලකුණු කිරීමට තට්ටු කරන්න')}
                            </p>

                            <Separator className="mb-4" />

                            <ul className="space-y-3">
                                {recipe.ingredients.map((ingredient, i) => {
                                    const checked = checkedIngredients.has(i);
                                    return (
                                        <li key={i} className="flex items-start gap-3">
                                            <Checkbox
                                                id={`ingredient-${i}`}
                                                checked={checked}
                                                onCheckedChange={() => toggleIngredient(i)}
                                                className="mt-0.5"
                                            />
                                            <label
                                                htmlFor={`ingredient-${i}`}
                                                className={cn(
                                                    'text-sm leading-relaxed cursor-pointer select-none transition-colors',
                                                    checked
                                                        ? 'line-through text-muted-foreground/60'
                                                        : 'text-foreground'
                                                )}
                                            >
                                                {ingredient}
                                            </label>
                                        </li>
                                    );
                                })}
                            </ul>

                            {/* Checked progress */}
                            {recipe.ingredients.length > 0 && (
                                <div className="mt-4 pt-4 border-t">
                                    <p className="text-xs text-muted-foreground text-center">
                                        {checkedIngredients.size}/{recipe.ingredients.length}{' '}
                                        {t('checked', 'සලකුණු කළා')}
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* ── Steps ─────────────────────────────────────────────── */}
                <div className="lg:col-span-2">
                    <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-6">
                        <span>{'\uD83D\uDCDD'}</span>
                        {t('Instructions', 'උපදෙස්')}
                    </h2>

                    <div className="space-y-4">
                        {steps.map((step, i) => (
                            <Card
                                key={i}
                                className={cn(
                                    'transition-all duration-200 hover:shadow-md',
                                    'hover:border-primary/20'
                                )}
                            >
                                <CardContent className="p-5 flex gap-4 items-start">
                                    {/* Step number circle */}
                                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold flex-shrink-0">
                                        {i + 1}
                                    </div>
                                    <p className="text-foreground leading-relaxed pt-0.5 flex-1">
                                        {step}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── Related Products ─────────────────────────────────────── */}
            {relatedProducts.length > 0 && (
                <div className="mt-12">
                    <Separator className="mb-8" />

                    <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-6">
                        <ShoppingBasket className="h-5 w-5 text-primary" />
                        {t('Related Products', 'අදාළ නිෂ්පාදන')}
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {relatedProducts.map((product) => (
                            <Link
                                key={product.id}
                                href={`/products/${product.id}`}
                                className="group block"
                            >
                                <Card
                                    className={cn(
                                        'overflow-hidden transition-all duration-300',
                                        'hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1'
                                    )}
                                >
                                    {/* Product image / fallback */}
                                    <div className="relative h-32 bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950/30 dark:to-emerald-900/20 flex items-center justify-center">
                                        {product.images && product.images.length > 0 ? (
                                            <Image
                                                src={product.images[0]}
                                                alt={t(product.name_en, product.name_si)}
                                                fill
                                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                                            />
                                        ) : (
                                            <span className="text-4xl select-none">{'\uD83E\uDD66'}</span>
                                        )}
                                    </div>

                                    <CardContent className="p-4">
                                        <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                                            {t(product.name_en, product.name_si)}
                                        </h3>
                                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                                            {t(product.description_en, product.description_si)}
                                        </p>
                                        {product.basePrice > 0 && (
                                            <Badge variant="secondary" className="mt-2 text-xs">
                                                Rs. {product.basePrice.toFixed(2)}
                                            </Badge>
                                        )}
                                    </CardContent>
                                </Card>
                            </Link>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Bottom back button ──────────────────────────────────── */}
            <div className="mt-12 text-center">
                <Button
                    variant="outline"
                    className="rounded-xl gap-2"
                    onClick={() => router.push('/recipes')}
                >
                    <ArrowLeft className="h-4 w-4" />
                    {t('Back to All Recipes', 'සියලුම වට්ටෝරු වෙත ආපසු')}
                </Button>
            </div>
        </div>
    );
}
