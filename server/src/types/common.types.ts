// Common types used across the application

export interface BilingualText {
    en: string;
    si: string;
}

export interface ApiResponse<T = unknown> {
    success: boolean;
    message: string;
    data?: T;
    error?: string;
    pagination?: PaginationInfo;
}

export interface PaginationInfo {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextCursor?: string | null;
}

export interface QueryFilters {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    search?: string;
    category?: string;
    type?: string;
    minPrice?: number;
    maxPrice?: number;
    badge?: string;
    language?: 'en' | 'si';
}

export interface TimestampFields {
    createdAt: string;
    updatedAt: string;
}
