'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Search, X, Clock, TrendingUp } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { api as apiClient } from '@/app/lib/api';
import { resolveProductImageUrl } from '@/app/lib/utils';

interface SearchResult {
    id: string;
    name_en: string;
    name_si: string;
    basePrice: number;
    imageUrl?: string;
    categoryId: string;
}

const RECENT_SEARCHES_KEY = 'veggie-recent-searches';
const MAX_RECENT = 5;

/**
 * Search autocomplete component with:
 * - Debounced API calls
 * - Recent searches (localStorage)
 * - Keyboard navigation
 * - Bilingual results (English/Sinhala)
 */
export function SearchAutocomplete() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const [isLoading, setIsLoading] = useState(false);

    const inputRef = useRef<HTMLInputElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const router = useRouter();
    const debounceTimer = useRef<NodeJS.Timeout | null>(null);

    // Load recent searches on mount
    useEffect(() => {
        try {
            const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
            if (saved) setRecentSearches(JSON.parse(saved));
        } catch { /* ignore */ }
    }, []);

    // Save recent search
    const saveRecentSearch = useCallback((term: string) => {
        const updated = [term, ...recentSearches.filter(s => s !== term)].slice(0, MAX_RECENT);
        setRecentSearches(updated);
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    }, [recentSearches]);

    // Debounced search
    useEffect(() => {
        if (query.length < 2) {
            setResults([]);
            return;
        }

        if (debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        debounceTimer.current = setTimeout(async () => {
            setIsLoading(true);
            try {
                const response = await apiClient.get<SearchResult[]>(`/products/search?q=${encodeURIComponent(query)}&limit=6`);
                setResults(response.data || []);
            } catch {
                setResults([]);
            } finally {
                setIsLoading(false);
            }
        }, 300);

        return () => {
            if (debounceTimer.current) clearTimeout(debounceTimer.current);
        };
    }, [query]);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target as Node) &&
                !inputRef.current?.contains(e.target as Node)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
        const totalItems = results.length || recentSearches.length;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => (prev + 1) % totalItems);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => (prev - 1 + totalItems) % totalItems);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (selectedIndex >= 0 && results[selectedIndex]) {
                goToProduct(results[selectedIndex]);
            } else if (selectedIndex >= 0 && !results.length && recentSearches[selectedIndex]) {
                setQuery(recentSearches[selectedIndex]);
            } else if (query) {
                goToSearch(query);
            }
        } else if (e.key === 'Escape') {
            setIsOpen(false);
            inputRef.current?.blur();
        }
    };

    const goToProduct = (product: SearchResult) => {
        saveRecentSearch(product.name_en);
        setIsOpen(false);
        router.push(`/products/${product.id}`);
    };

    const goToSearch = (term: string) => {
        saveRecentSearch(term);
        setIsOpen(false);
        router.push(`/products?search=${encodeURIComponent(term)}`);
    };

    const clearRecent = () => {
        setRecentSearches([]);
        localStorage.removeItem(RECENT_SEARCHES_KEY);
    };

    const showDropdown = isOpen && (query.length >= 2 || recentSearches.length > 0);

    return (
        <div className="relative w-full max-w-md">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    ref={inputRef}
                    type="search"
                    placeholder="Search vegetables... එළවළු සොයන්න..."
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setSelectedIndex(-1);
                        setIsOpen(true);
                    }}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    className="pl-9 pr-9"
                    aria-label="Search products"
                    aria-expanded={showDropdown}
                    aria-haspopup="listbox"
                    role="combobox"
                />
                {query && (
                    <button
                        onClick={() => { setQuery(''); setResults([]); }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        aria-label="Clear search"
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
            </div>

            {showDropdown && (
                <div
                    ref={dropdownRef}
                    className="absolute top-full mt-1 w-full bg-background border rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto"
                    role="listbox"
                >
                    {/* Search results */}
                    {results.length > 0 && (
                        <div>
                            {results.map((product, i) => (
                                <button
                                    key={product.id}
                                    onClick={() => goToProduct(product)}
                                    className={`w-full text-left px-4 py-2 flex items-center gap-3 hover:bg-accent/50 transition-colors ${
                                        selectedIndex === i ? 'bg-accent' : ''
                                    }`}
                                    role="option"
                                    aria-selected={selectedIndex === i}
                                >
                                    {product.imageUrl && (
                                        <Image
                                            src={resolveProductImageUrl(product.imageUrl)}
                                            alt={product.name_en}
                                            className="w-8 h-8 rounded object-cover"
                                            width={32}
                                            height={32}
                                        />
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate">{product.name_en}</p>
                                        <p className="text-xs text-muted-foreground truncate">{product.name_si}</p>
                                    </div>
                                    <span className="text-sm font-semibold text-green-600 whitespace-nowrap">
                                        LKR {product.basePrice}
                                    </span>
                                </button>
                            ))}
                            {query && (
                                <button
                                    onClick={() => goToSearch(query)}
                                    className="w-full text-left px-4 py-2 text-sm text-primary hover:bg-accent/50 border-t flex items-center gap-2"
                                >
                                    <TrendingUp className="h-4 w-4" />
                                    See all results for &quot;{query}&quot;
                                </button>
                            )}
                        </div>
                    )}

                    {/* Loading state */}
                    {isLoading && query.length >= 2 && (
                        <div className="px-4 py-3 text-sm text-muted-foreground text-center">
                            Searching...
                        </div>
                    )}

                    {/* No results */}
                    {!isLoading && query.length >= 2 && results.length === 0 && (
                        <div className="px-4 py-3 text-sm text-muted-foreground text-center">
                            No products found for &quot;{query}&quot;
                        </div>
                    )}

                    {/* Recent searches (when no query) */}
                    {query.length < 2 && recentSearches.length > 0 && (
                        <div>
                            <div className="flex items-center justify-between px-4 py-2 border-b">
                                <span className="text-xs font-medium text-muted-foreground uppercase">
                                    Recent Searches
                                </span>
                                <button
                                    onClick={clearRecent}
                                    className="text-xs text-muted-foreground hover:text-foreground"
                                >
                                    Clear
                                </button>
                            </div>
                            {recentSearches.map((term, i) => (
                                <button
                                    key={term}
                                    onClick={() => { setQuery(term); goToSearch(term); }}
                                    className={`w-full text-left px-4 py-2 flex items-center gap-2 hover:bg-accent/50 text-sm ${
                                        selectedIndex === i ? 'bg-accent' : ''
                                    }`}
                                    role="option"
                                    aria-selected={selectedIndex === i}
                                >
                                    <Clock className="h-3 w-3 text-muted-foreground" />
                                    {term}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
