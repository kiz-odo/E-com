import dotenv from 'dotenv';
dotenv.config();

import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { now, buildSearchTerms } from '../utils/helpers';
import { normalizeProductWeightOptions } from '../utils/productWeights';

// ─── Seed Data ────────────────────────────────────────────────────────

const timestamp = now();

// ─── Categories ───────────────────────────────────────────────────────
const categories = [
    {
        id: 'cat-vegetables',
        name_en: 'Vegetables',
        name_si: 'එළවළු',
        description_en: 'Fresh daily vegetables',
        description_si: 'දිනපතා නැවුම් එළවළු',
        icon: '🥬',
        image: '/images/categories/vegetables.jpg',
        sortOrder: 1,
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'cat-fruits',
        name_en: 'Fruits',
        name_si: 'පළතුරු',
        description_en: 'Seasonal and tropical fruits',
        description_si: 'සෘතුමය සහ නිවර්තන පළතුරු',
        icon: '🍌',
        image: '/images/categories/fruits.jpg',
        sortOrder: 2,
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'cat-leafy-greens',
        name_en: 'Leafy Greens',
        name_si: 'පලා වර්ග',
        description_en: 'Fresh leafy greens and herbs',
        description_si: 'නැවුම් පලා වර්ග',
        icon: '🥗',
        image: '/images/categories/leafy-greens.jpg',
        sortOrder: 3,
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'cat-spices',
        name_en: 'Spices & Herbs',
        name_si: 'කුළුබඩු',
        description_en: 'Fresh spices and aromatic herbs',
        description_si: 'නැවුම් කුළුබඩු සහ සුවඳ ශාක',
        icon: '🌶️',
        image: '/images/categories/spices.jpg',
        sortOrder: 4,
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
];

// ─── Products ─────────────────────────────────────────────────────────
const products = [
    // ── Vegetables ──
    {
        id: 'prod-tomato',
        name_en: 'Tomato',
        name_si: 'තක්කාලි',
        description_en: 'Fresh ripe tomatoes, perfect for curries and salads',
        description_si: 'නැවුම් ඉදුණු තක්කාලි, කරි සහ සලාද සඳහා සුදුසුය',
        categoryId: 'cat-vegetables',
        type: 'normal' as const,
        basePrice: 280,
        weightOptions: [
            { weight: '250g', price: 70, unit: 'g' as const },
            { weight: '500g', price: 140, unit: 'g' as const },
            { weight: '1kg', price: 280, unit: 'kg' as const },
        ],
        stock: 150,
        badges: ['today_fresh', 'best_seller'],
        images: ['/images/products/tomato.jpg'],
        isActive: true,
    },
    {
        id: 'prod-eggplant',
        name_en: 'Eggplant (Brinjal)',
        name_si: 'වම්බටු',
        description_en: 'Sri Lankan purple eggplant, ideal for moju and curries',
        description_si: 'ශ්‍රී ලාංකික දම් පැහැති වම්බටු, මෝජු සහ කරි සඳහා',
        categoryId: 'cat-vegetables',
        type: 'normal' as const,
        basePrice: 320,
        weightOptions: [
            { weight: '250g', price: 80, unit: 'g' as const },
            { weight: '500g', price: 160, unit: 'g' as const },
            { weight: '1kg', price: 320, unit: 'kg' as const },
        ],
        stock: 80,
        badges: ['today_fresh'],
        images: ['/images/products/eggplant.jpg'],
        isActive: true,
    },
    {
        id: 'prod-carrot',
        name_en: 'Carrot',
        name_si: 'කැරට්',
        description_en: 'Crunchy organic carrots, great for salads and juicing',
        description_si: 'දැඩි කාබනික කැරට්, සලාද සහ යුෂ සඳහා',
        categoryId: 'cat-vegetables',
        type: 'organic' as const,
        basePrice: 350,
        weightOptions: [
            { weight: '250g', price: 90, unit: 'g' as const },
            { weight: '500g', price: 175, unit: 'g' as const },
            { weight: '1kg', price: 350, unit: 'kg' as const },
        ],
        stock: 120,
        badges: ['new_arrival', 'today_fresh'],
        images: ['/images/products/carrot.jpg'],
        isActive: true,
    },
    {
        id: 'prod-potato',
        name_en: 'Potato',
        name_si: 'අල',
        description_en: 'Farm-fresh potatoes for all your cooking needs',
        description_si: 'ගොවිපලෙන් නැවුම් අල',
        categoryId: 'cat-vegetables',
        type: 'normal' as const,
        basePrice: 260,
        weightOptions: [
            { weight: '500g', price: 130, unit: 'g' as const },
            { weight: '1kg', price: 260, unit: 'kg' as const },
            { weight: '2kg', price: 500, unit: 'kg' as const },
        ],
        stock: 200,
        badges: ['best_seller'],
        images: ['/images/products/potato.jpg'],
        isActive: true,
    },
    {
        id: 'prod-onion',
        name_en: 'Red Onion',
        name_si: 'රතු ලූණු',
        description_en: 'Essential red onions for everyday cooking',
        description_si: 'දිනපතා ඉවීමට අත්‍යවශ්‍ය රතු ලූණු',
        categoryId: 'cat-vegetables',
        type: 'normal' as const,
        basePrice: 390,
        weightOptions: [
            { weight: '250g', price: 100, unit: 'g' as const },
            { weight: '500g', price: 195, unit: 'g' as const },
            { weight: '1kg', price: 390, unit: 'kg' as const },
        ],
        stock: 180,
        badges: ['price_drop'],
        images: ['/images/products/onion.jpg'],
        isActive: true,
    },
    {
        id: 'prod-beans',
        name_en: 'Green Beans',
        name_si: 'බෝංචි',
        description_en: 'Fresh crunchy green beans',
        description_si: 'නැවුම් දැඩි බෝංචි',
        categoryId: 'cat-vegetables',
        type: 'normal' as const,
        basePrice: 380,
        weightOptions: [
            { weight: '250g', price: 95, unit: 'g' as const },
            { weight: '500g', price: 190, unit: 'g' as const },
            { weight: '1kg', price: 380, unit: 'kg' as const },
        ],
        stock: 60,
        badges: ['today_fresh'],
        images: ['/images/products/beans.jpg'],
        isActive: true,
    },
    {
        id: 'prod-cabbage',
        name_en: 'Cabbage',
        name_si: 'ගෝවා',
        description_en: 'Fresh green cabbage, perfect for mallung',
        description_si: 'නැවුම් හරිත ගෝවා, මැල්ලුම් සඳහා',
        categoryId: 'cat-vegetables',
        type: 'normal' as const,
        basePrice: 180,
        weightOptions: [
            { weight: '500g', price: 90, unit: 'g' as const },
            { weight: '1kg', price: 180, unit: 'kg' as const },
        ],
        stock: 90,
        badges: [],
        images: ['/images/products/cabbage.jpg'],
        isActive: true,
    },
    {
        id: 'prod-bitter-gourd',
        name_en: 'Bitter Gourd',
        name_si: 'කරවිල',
        description_en: 'Fresh bitter gourd, great for healthy curry',
        description_si: 'නැවුම් කරවිල, සෞඛ්‍ය සම්පන්න කරි සඳහා',
        categoryId: 'cat-vegetables',
        type: 'normal' as const,
        basePrice: 420,
        weightOptions: [
            { weight: '250g', price: 105, unit: 'g' as const },
            { weight: '500g', price: 210, unit: 'g' as const },
            { weight: '1kg', price: 420, unit: 'kg' as const },
        ],
        stock: 45,
        badges: ['new_arrival'],
        images: ['/images/products/bitter-gourd.jpg'],
        isActive: true,
    },
    {
        id: 'prod-pumpkin',
        name_en: 'Pumpkin',
        name_si: 'වට්ටක්කා',
        description_en: 'Sweet local pumpkin for curry and desserts',
        description_si: 'කරි සහ රසකැවිලි සඳහා මිහිරි දේශීය වට්ටක්කා',
        categoryId: 'cat-vegetables',
        type: 'normal' as const,
        basePrice: 200,
        weightOptions: [
            { weight: '500g', price: 100, unit: 'g' as const },
            { weight: '1kg', price: 200, unit: 'kg' as const },
            { weight: '2kg', price: 380, unit: 'kg' as const },
        ],
        stock: 70,
        badges: ['best_seller'],
        images: ['/images/products/pumpkin.jpg'],
        isActive: true,
    },
    // ── Fruits ──
    {
        id: 'prod-banana',
        name_en: 'Banana (Ambul)',
        name_si: 'ඇඹුල් කෙසෙල්',
        description_en: 'Sweet Sri Lankan Ambul bananas',
        description_si: 'මිහිරි ශ්‍රී ලාංකික ඇඹුල් කෙසෙල්',
        categoryId: 'cat-fruits',
        type: 'normal' as const,
        basePrice: 300,
        weightOptions: [
            { weight: '500g', price: 150, unit: 'g' as const },
            { weight: '1kg', price: 300, unit: 'kg' as const },
        ],
        stock: 100,
        badges: ['today_fresh', 'best_seller'],
        images: ['/images/products/banana.jpg'],
        isActive: true,
    },
    {
        id: 'prod-papaya',
        name_en: 'Papaya',
        name_si: 'ගස් ලබු',
        description_en: 'Ripe sweet papaya, rich in vitamins',
        description_si: 'ඉදුණු මිහිරි ගස් ලබු, විටමින් බහුල',
        categoryId: 'cat-fruits',
        type: 'normal' as const,
        basePrice: 250,
        weightOptions: [
            { weight: '500g', price: 125, unit: 'g' as const },
            { weight: '1kg', price: 250, unit: 'kg' as const },
        ],
        stock: 40,
        badges: ['today_fresh'],
        images: ['/images/products/papaya.jpg'],
        isActive: true,
    },
    {
        id: 'prod-lime',
        name_en: 'Lime',
        name_si: 'දෙහි',
        description_en: 'Fresh limes for juice and cooking',
        description_si: 'යුෂ සහ ඉවීම සඳහා නැවුම් දෙහි',
        categoryId: 'cat-fruits',
        type: 'normal' as const,
        basePrice: 450,
        weightOptions: [
            { weight: '250g', price: 115, unit: 'g' as const },
            { weight: '500g', price: 225, unit: 'g' as const },
            { weight: '1kg', price: 450, unit: 'kg' as const },
        ],
        stock: 130,
        badges: [],
        images: ['/images/products/lime.jpg'],
        isActive: true,
    },
    // ── Leafy Greens ──
    {
        id: 'prod-spinach',
        name_en: 'Spinach (Nivithi)',
        name_si: 'නිවිති',
        description_en: 'Fresh nivithi leaves, packed with iron',
        description_si: 'නැවුම් නිවිති කොළ, යකඩ බහුල',
        categoryId: 'cat-leafy-greens',
        type: 'organic' as const,
        basePrice: 150,
        weightOptions: [
            { weight: '250g', price: 40, unit: 'g' as const },
            { weight: '500g', price: 75, unit: 'g' as const },
            { weight: '1kg', price: 150, unit: 'kg' as const },
        ],
        stock: 60,
        badges: ['today_fresh', 'new_arrival'],
        images: ['/images/products/spinach.jpg'],
        isActive: true,
    },
    {
        id: 'prod-kangkung',
        name_en: 'Kangkung (Water Spinach)',
        name_si: 'කංකුන්',
        description_en: 'Fresh kangkung for stir-fry and mallung',
        description_si: 'බැදීම සහ මැල්ලුම් සඳහා නැවුම් කංකුන්',
        categoryId: 'cat-leafy-greens',
        type: 'normal' as const,
        basePrice: 120,
        weightOptions: [
            { weight: '250g', price: 30, unit: 'g' as const },
            { weight: '500g', price: 60, unit: 'g' as const },
            { weight: '1kg', price: 120, unit: 'kg' as const },
        ],
        stock: 50,
        badges: ['today_fresh'],
        images: ['/images/products/kangkung.jpg'],
        isActive: true,
    },
    // ── Spices ──
    {
        id: 'prod-green-chili',
        name_en: 'Green Chili',
        name_si: 'අමු මිරිස්',
        description_en: 'Fresh green chillies for authentic Sri Lankan flavor',
        description_si: 'ශ්‍රී ලාංකික රසය සඳහා නැවුම් අමු මිරිස්',
        categoryId: 'cat-spices',
        type: 'normal' as const,
        basePrice: 550,
        weightOptions: [
            { weight: '100g', price: 55, unit: 'g' as const },
            { weight: '250g', price: 140, unit: 'g' as const },
            { weight: '500g', price: 275, unit: 'g' as const },
        ],
        stock: 90,
        badges: ['today_fresh'],
        images: ['/images/products/green-chili.jpg'],
        isActive: true,
    },
    {
        id: 'prod-ginger',
        name_en: 'Ginger',
        name_si: 'ඉඟුරු',
        description_en: 'Fresh ginger root for cooking and tea',
        description_si: 'ඉවීම සහ තේ සඳහා නැවුම් ඉඟුරු',
        categoryId: 'cat-spices',
        type: 'organic' as const,
        basePrice: 800,
        weightOptions: [
            { weight: '100g', price: 80, unit: 'g' as const },
            { weight: '250g', price: 200, unit: 'g' as const },
            { weight: '500g', price: 400, unit: 'g' as const },
        ],
        stock: 70,
        badges: ['new_arrival'],
        images: ['/images/products/ginger.jpg'],
        isActive: true,
    },
    {
        id: 'prod-garlic',
        name_en: 'Garlic',
        name_si: 'සුදු ලූණු',
        description_en: 'Aromatic garlic bulbs for every meal',
        description_si: 'සෑම ආහාරයකටම සුවඳ සුදු ලූණු',
        categoryId: 'cat-spices',
        type: 'normal' as const,
        basePrice: 900,
        weightOptions: [
            { weight: '100g', price: 90, unit: 'g' as const },
            { weight: '250g', price: 225, unit: 'g' as const },
            { weight: '500g', price: 450, unit: 'g' as const },
        ],
        stock: 100,
        badges: ['best_seller'],
        images: ['/images/products/garlic.jpg'],
        isActive: true,
    },
];

// ─── Combo Deals ──────────────────────────────────────────────────────
const combos = [
    {
        id: 'combo-soup-pack',
        name_en: 'Soup Pack',
        name_si: 'සුප් පැක්',
        description_en: 'Everything you need for a perfect vegetable soup: carrots, potatoes, beans, and cabbage',
        description_si: 'පරිපූර්ණ එළවළු සුප් එකක් සඳහා අවශ්‍ය සියල්ල',
        items: [
            { productId: 'prod-carrot', weight: '250g', quantity: 1 },
            { productId: 'prod-potato', weight: '500g', quantity: 1 },
            { productId: 'prod-beans', weight: '250g', quantity: 1 },
            { productId: 'prod-cabbage', weight: '500g', quantity: 1 },
        ],
        originalPrice: 505,
        comboPrice: 399,
        discount: 21,
        image: '/images/combos/soup-pack.jpg',
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'combo-curry-pack',
        name_en: 'Curry Night Pack',
        name_si: 'කරි පැක්',
        description_en: 'Classic Sri Lankan curry night essentials: eggplant, potatoes, onions, green chili, and garlic',
        description_si: 'සම්භාව්‍ය ශ්‍රී ලාංකික කරි රාත්‍රිය සඳහා අත්‍යවශ්‍ය',
        items: [
            { productId: 'prod-eggplant', weight: '500g', quantity: 1 },
            { productId: 'prod-potato', weight: '500g', quantity: 1 },
            { productId: 'prod-onion', weight: '250g', quantity: 1 },
            { productId: 'prod-green-chili', weight: '100g', quantity: 1 },
            { productId: 'prod-garlic', weight: '100g', quantity: 1 },
        ],
        originalPrice: 535,
        comboPrice: 449,
        discount: 16,
        image: '/images/combos/curry-pack.jpg',
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'combo-salad-pack',
        name_en: 'Fresh Salad Pack',
        name_si: 'සලාද පැක්',
        description_en: 'Healthy salad ingredients: tomatoes, carrots, and cabbage',
        description_si: 'සෞඛ්‍ය සම්පන්න සලාද අමුද්‍රව්‍ය',
        items: [
            { productId: 'prod-tomato', weight: '250g', quantity: 1 },
            { productId: 'prod-carrot', weight: '250g', quantity: 1 },
            { productId: 'prod-cabbage', weight: '500g', quantity: 1 },
            { productId: 'prod-lime', weight: '250g', quantity: 1 },
        ],
        originalPrice: 375,
        comboPrice: 299,
        discount: 20,
        image: '/images/combos/salad-pack.jpg',
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'combo-green-pack',
        name_en: 'Healthy Greens Pack',
        name_si: 'පලා පැක්',
        description_en: 'Nutrient-rich leafy greens pack: spinach, kangkung, and cabbage',
        description_si: 'පෝෂ්‍ය සමෘද්ධ පලා පැක්',
        items: [
            { productId: 'prod-spinach', weight: '250g', quantity: 1 },
            { productId: 'prod-kangkung', weight: '250g', quantity: 1 },
            { productId: 'prod-cabbage', weight: '500g', quantity: 1 },
        ],
        originalPrice: 160,
        comboPrice: 129,
        discount: 19,
        image: '/images/combos/green-pack.jpg',
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'combo-weekly-essentials',
        name_en: 'Weekly Essentials Box',
        name_si: 'සතිපතා අත්‍යවශ්‍ය පෙට්ටිය',
        description_en: 'Your weekly cooking essentials: tomato, potato, onion, carrot, chili, and garlic',
        description_si: 'ඔබේ සතිපතා ඉවීම් අත්‍යවශ්‍ය',
        items: [
            { productId: 'prod-tomato', weight: '1kg', quantity: 1 },
            { productId: 'prod-potato', weight: '1kg', quantity: 1 },
            { productId: 'prod-onion', weight: '500g', quantity: 1 },
            { productId: 'prod-carrot', weight: '500g', quantity: 1 },
            { productId: 'prod-green-chili', weight: '250g', quantity: 1 },
            { productId: 'prod-garlic', weight: '250g', quantity: 1 },
        ],
        originalPrice: 1350,
        comboPrice: 1099,
        discount: 19,
        image: '/images/combos/weekly-essentials.jpg',
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
];

// ─── Recipes ──────────────────────────────────────────────────────────
const recipes = [
    {
        id: 'recipe-wambatu-moju',
        title_en: 'Wambatu Moju (Eggplant Pickle)',
        title_si: 'වම්බටු මෝජු',
        ingredients: ['Eggplant 500g', 'Red Onion 2', 'Green Chili 5', 'Vinegar 3 tbsp', 'Sugar 2 tbsp', 'Salt', 'Oil'],
        steps_en: [
            'Cut eggplant into strips and deep fry until golden.',
            'Fry onions, green chili, and curry leaves in oil.',
            'Add vinegar, sugar, salt and mix well.',
            'Add fried eggplant and toss gently.',
            'Serve as a side dish with rice.',
        ],
        steps_si: [
            'වම්බටු කූරු කපා රන්වන් වන තෙක් බැදගන්න.',
            'ලූණු, අමු මිරිස් සහ කරපිංචා තෙල්වල බදින්න.',
            'විනාකිරි, සීනි, ලුණු දමා හොඳින් මිශ්‍ර කරන්න.',
            'බැද ගත් වම්බටු එකතු කර මෘදු ලෙස මිශ්‍ර කරන්න.',
            'බත් සමග අතුරු ආහාරයක් ලෙස ඉදිරිපත් කරන්න.',
        ],
        image: '/images/recipes/wambatu-moju.jpg',
        relatedProducts: ['prod-eggplant', 'prod-onion', 'prod-green-chili'],
        cookingTime: '30 min',
        servings: 4,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'recipe-carrot-curry',
        title_en: 'Carrot Curry',
        title_si: 'කැරට් කරිය',
        ingredients: ['Carrot 500g', 'Coconut Milk 200ml', 'Onion 1', 'Green Chili 3', 'Curry Leaves', 'Turmeric', 'Salt'],
        steps_en: [
            'Peel and cut carrots into rounds.',
            'Sauté onions and green chili.',
            'Add carrots, turmeric, and salt.',
            'Pour coconut milk and simmer for 15 minutes.',
            'Serve hot with rice.',
        ],
        steps_si: [
            'කැරට් පොත්ත ගලවා වටකුරට කපන්න.',
            'ලූණු සහ අමු මිරිස් බදින්න.',
            'කැරට්, කහ සහ ලුණු එකතු කරන්න.',
            'පොල් කිරි දමා විනාඩි 15 මත්තෙන් උයන්න.',
            'බත් සමග උණුසුම්ව ඉදිරිපත් කරන්න.',
        ],
        image: '/images/recipes/carrot-curry.jpg',
        relatedProducts: ['prod-carrot', 'prod-onion', 'prod-green-chili'],
        cookingTime: '25 min',
        servings: 4,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'recipe-kangkung-mallung',
        title_en: 'Kangkung Mallung',
        title_si: 'කංකුන් මැල්ලුම',
        ingredients: ['Kangkung 500g', 'Grated Coconut 1 cup', 'Onion 1', 'Green Chili 2', 'Turmeric', 'Salt'],
        steps_en: [
            'Wash and finely chop kangkung.',
            'Mix with grated coconut, chopped onions, and green chili.',
            'Add turmeric and salt.',
            'Cook on low heat for 10 minutes, stirring frequently.',
            'Serve with rice and curry.',
        ],
        steps_si: [
            'කංකුන් සෝදා සිහින්ව කපන්න.',
            'ගොරකා පොල්, ලූණු සහ අමු මිරිස් සමග මිශ්‍ර කරන්න.',
            'කහ සහ ලුණු එකතු කරන්න.',
            'මද ගිනියෙන් විනාඩි 10 නිතර හැන්ද ගාමින් උයන්න.',
            'බත් සහ කරි සමග ඉදිරිපත් කරන්න.',
        ],
        image: '/images/recipes/kangkung-mallung.jpg',
        relatedProducts: ['prod-kangkung', 'prod-onion', 'prod-green-chili'],
        cookingTime: '15 min',
        servings: 4,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'recipe-pumpkin-curry',
        title_en: 'Sweet Pumpkin Curry',
        title_si: 'මිහිරි වට්ටක්කා කරිය',
        ingredients: ['Pumpkin 500g', 'Coconut Milk 300ml', 'Onion 1', 'Garlic 3 cloves', 'Mustard Seeds', 'Curry Leaves'],
        steps_en: [
            'Cut pumpkin into cubes.',
            'Temper mustard seeds, curry leaves, and onion.',
            'Add pumpkin and cook for 5 minutes.',
            'Pour coconut milk, add salt, and simmer until tender.',
            'Serve with rice.',
        ],
        steps_si: [
            'වට්ටක්කා කුට්ටි ලෙස කපන්න.',
            'අබ ඇට, කරපිංචා සහ ලූණු තාලනය කරන්න.',
            'වට්ටක්කා දමා විනාඩි 5 උයන්න.',
            'පොල් කිරි දමා, ලුණු එකතු කර මෘදු වන තෙක් උයන්න.',
            'බත් සමග ඉදිරිපත් කරන්න.',
        ],
        image: '/images/recipes/pumpkin-curry.jpg',
        relatedProducts: ['prod-pumpkin', 'prod-onion', 'prod-garlic'],
        cookingTime: '30 min',
        servings: 4,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'recipe-tomato-sambol',
        title_en: 'Tomato Sambol',
        title_si: 'තක්කාලි සම්බෝල',
        ingredients: ['Tomato 3', 'Red Onion 1', 'Green Chili 3', 'Lime juice', 'Salt', 'Chili powder'],
        steps_en: [
            'Dice tomatoes and onion finely.',
            'Chop green chilies.',
            'Mix all ingredients in a bowl.',
            'Add lime juice, salt, and chili powder.',
            'Serve fresh as a condiment with rice.',
        ],
        steps_si: [
            'තක්කාලි සහ ලූණු සිහින්ව කපන්න.',
            'අමු මිරිස් කපන්න.',
            'සියලු අමුද්‍රව්‍ය භාජනයක මිශ්‍ර කරන්න.',
            'දෙහි යුෂ, ලුණු සහ මිරිස් කුඩු එකතු කරන්න.',
            'බත් සමග ආහාර රසගාවක් ලෙස නැවුම්ව ඉදිරිපත් කරන්න.',
        ],
        image: '/images/recipes/tomato-sambol.jpg',
        relatedProducts: ['prod-tomato', 'prod-onion', 'prod-green-chili', 'prod-lime'],
        cookingTime: '10 min',
        servings: 4,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
];

// ─── Delivery Areas ───────────────────────────────────────────────────
const deliveryAreas = [
    {
        id: 'area-colombo',
        areaName: 'Colombo',
        postalCodes: ['00100', '00200', '00300', '00400', '00500', '00600', '00700', '00800'],
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'area-dehiwala',
        areaName: 'Dehiwala-Mount Lavinia',
        postalCodes: ['10350', '10370'],
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'area-nugegoda',
        areaName: 'Nugegoda',
        postalCodes: ['10250'],
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
];

// ─── Users ────────────────────────────────────────────────────────────
const users = [
    {
        uid: 'admin-001',
        email: 'admin@veggie-ecom.lk',
        name: 'Admin User',
        phone: '+94771234567',
        role: 'admin',
        addresses: [],
        loyaltyPoints: 0,
        preferredLanguage: 'en',
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        uid: 'dev-user-001',
        email: 'dev@veggie-ecom.lk',
        name: 'Dev Customer',
        phone: '+94779876543',
        role: 'customer',
        addresses: [
            {
                id: 'addr-1',
                label: 'Home',
                addressLine1: '123 Galle Road',
                city: 'Colombo',
                postalCode: '00300',
            },
        ],
        loyaltyPoints: 250,
        preferredLanguage: 'en',
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        uid: 'customer-002',
        email: 'kamal@example.com',
        name: 'Kamal Perera',
        phone: '+94775551234',
        role: 'customer',
        addresses: [
            {
                id: 'addr-2',
                label: 'Home',
                addressLine1: '45 Temple Road',
                city: 'Nugegoda',
                postalCode: '10250',
            },
        ],
        loyaltyPoints: 100,
        preferredLanguage: 'si',
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        uid: 'dev-driver-001',
        email: 'driver@veggie-ecom.lk',
        name: 'Nimal Driver',
        phone: '+94773334444',
        role: 'driver',
        addresses: [],
        loyaltyPoints: 0,
        preferredLanguage: 'si',
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    },
];

// ─── Seed Function ────────────────────────────────────────────────────
async function seed() {
    console.log('🌱 Starting database seed...\n');

    try {
        // Seed Categories
        console.log('📂 Seeding categories...');
        for (const cat of categories) {
            await db.collection(COLLECTIONS.CATEGORIES).doc(cat.id).set(cat);
        }
        console.log(`   ✅ ${categories.length} categories seeded`);

        // Seed Products
        console.log('🥬 Seeding products...');
        for (const product of products) {
            const fullProduct = {
                ...product,
                weightOptions: normalizeProductWeightOptions({
                    categoryId: product.categoryId,
                    basePrice: product.basePrice,
                    weightOptions: product.weightOptions,
                }),
                searchTerms: buildSearchTerms(product.name_en, product.name_si, product.description_en),
                createdAt: timestamp,
                updatedAt: timestamp,
            };
            await db.collection(COLLECTIONS.PRODUCTS).doc(product.id).set(fullProduct);
        }
        console.log(`   ✅ ${products.length} products seeded`);

        // Seed Combos
        console.log('🎁 Seeding combo deals...');
        for (const combo of combos) {
            await db.collection(COLLECTIONS.COMBOS).doc(combo.id).set(combo);
        }
        console.log(`   ✅ ${combos.length} combos seeded`);

        // Seed Recipes
        console.log('👨‍🍳 Seeding recipes...');
        for (const recipe of recipes) {
            await db.collection(COLLECTIONS.RECIPES).doc(recipe.id).set(recipe);
        }
        console.log(`   ✅ ${recipes.length} recipes seeded`);

        // Seed Delivery Areas
        console.log('🚚 Seeding delivery areas...');
        for (const area of deliveryAreas) {
            await db.collection(COLLECTIONS.DELIVERY_AREAS).doc(area.id).set(area);
        }
        console.log(`   ✅ ${deliveryAreas.length} delivery areas seeded`);

        // Seed Users
        console.log('👤 Seeding users...');
        for (const user of users) {
            await db.collection(COLLECTIONS.USERS).doc(user.uid).set(user);
        }
        console.log(`   ✅ ${users.length} users seeded`);

        console.log('\n════════════════════════════════════════');
        console.log('🎉 Database seeding completed successfully!');
        console.log('════════════════════════════════════════');
        console.log(`\n📊 Summary:`);
        console.log(`   📂 Categories: ${categories.length}`);
        console.log(`   🥬 Products:   ${products.length}`);
        console.log(`   🎁 Combos:     ${combos.length}`);
        console.log(`   👨‍🍳 Recipes:    ${recipes.length}`);
        console.log(`   🚚 Delivery Areas: ${deliveryAreas.length}`);
        console.log(`   👤 Users:      ${users.length}`);
        console.log(`\n👨‍💼 Admin Login: admin@veggie-ecom.lk`);
        console.log(`👤 Test Customer: dev@veggie-ecom.lk (250 loyalty points)`);
        console.log(`🚗 Test Driver: driver@veggie-ecom.lk\n`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
}

seed();
