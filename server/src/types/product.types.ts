import { TimestampFields } from './common.types';

export interface WeightOption {
    weight: string;    // e.g., "250g", "500g", "1kg"
    price: number;     // price for this weight
    unit: 'g' | 'kg';
}

export interface Product extends TimestampFields {
    id: string;
    name_en: string;
    name_si: string;
    description_en: string;
    description_si: string;
    categoryId: string;
    type: 'organic' | 'normal';
    basePrice: number;
    weightOptions: WeightOption[];
    stock: number;
    badges: string[];
    images: string[];
    isActive: boolean;
    searchTerms: string[];  // lowercase terms for search (eng + sinhala)
}

export interface Category extends TimestampFields {
    id: string;
    name_en: string;
    name_si: string;
    description_en: string;
    description_si: string;
    icon: string;
    image: string;
    sortOrder: number;
    isActive: boolean;
}

export interface CreateProductDTO {
    name_en: string;
    name_si: string;
    description_en: string;
    description_si: string;
    categoryId: string;
    type: 'organic' | 'normal';
    basePrice: number;
    weightOptions: WeightOption[];
    stock: number;
    badges?: string[];
    images?: string[];
}

export interface UpdateProductDTO extends Partial<CreateProductDTO> {
    isActive?: boolean;
}
