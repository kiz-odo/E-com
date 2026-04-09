'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Users, ChefHat } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Recipe } from '@/app/types';
import { useLanguage } from '@/app/context/LanguageContext';
import api from '@/app/lib/api';
import { cn } from '@/lib/utils';

export default function RecipesPage() {
    const { t } = useLanguage();
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get<Recipe[]>('/recipes')
            .then(res => {
                if (res.data) setRecipes(res.data);
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="spinner" />
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-7xl px-4 py-8 pb-24">
            {/* Header */}
            <div className="mb-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-4">
                    <ChefHat className="h-4 w-4" />
                    {t('Cook with GreenBasket', 'GreenBasket එක්ක උයන්න')}
                </div>
                <h1 className="text-3xl font-bold text-foreground">
                    {t('Sri Lankan Recipes', 'ශ්‍රී ලාංකික වට්ටෝරු')}
                </h1>
                <p className="mt-1 text-muted-foreground">
                    {t(
                        'Discover traditional recipes using our fresh produce',
                        'අපගේ නැවුම් නිෂ්පාදන භාවිතයෙන් සාම්ප්‍රදායික වට්ටෝරු සොයාගන්න'
                    )}
                </p>
            </div>

            {/* Empty State */}
            {recipes.length === 0 ? (
                <div className="py-20 text-center">
                    <ChefHat className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-foreground">
                        {t('No recipes yet', 'වට්ටෝරු තවම නැත')}
                    </h2>
                    <p className="text-muted-foreground mt-1">
                        {t('Check back soon for delicious recipes!', 'රසවත් වට්ටෝරු සඳහා ඉක්මනින් නැවත පරීක්ෂා කරන්න!')}
                    </p>
                </div>
            ) : (
                /* Recipe Grid */
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {recipes.map(recipe => (
                        <Link key={recipe.id} href={`/recipes/${recipe.id}`} className="group block">
                            <Card className={cn(
                                'overflow-hidden transition-all duration-300',
                                'hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1'
                            )}>
                                {/* Recipe Image / Emoji */}
                                <div className="relative h-48 bg-gradient-to-br from-orange-50 to-amber-100 flex items-center justify-center">
                                    <span className="text-6xl transition-transform duration-500 group-hover:scale-110">
                                        {recipe.image || '🍳'}
                                    </span>
                                    <div className="absolute top-3 right-3">
                                        <Badge variant="secondary" className="text-xs">
                                            {recipe.ingredients.length} {t('ingredients', 'අමුද්‍රව්‍ය')}
                                        </Badge>
                                    </div>
                                </div>

                                <CardContent className="p-5">
                                    {/* Title */}
                                    <h2 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                                        {t(recipe.title_en, recipe.title_si)}
                                    </h2>

                                    {/* Meta Info */}
                                    <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <Clock className="h-4 w-4" />
                                            {recipe.cookingTime}
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Users className="h-4 w-4" />
                                            {recipe.servings} {t('servings', 'වේල')}
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
