import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: '🥬 Veggie E-Commerce API',
            version: '1.0.0',
            description: `
## Vegetable E-Commerce Platform API

A comprehensive bilingual (Sinhala/English) vegetable e-commerce backend API.

### Features
- 🌿 Product catalog with bilingual support
- 🛒 Persistent shopping cart
- 📦 Order management with delivery scheduling
- 💳 Multi-mode payments (COD, Bank Transfer, Online)
- 🎯 Loyalty points system
- 📱 Subscription packages (Weekly/Monthly veggie boxes)
- 👨‍🍳 Recipe suggestions
- 🎁 Combo deals & bundles
- 🚚 Driver delivery dashboard
- 📊 Admin analytics dashboard
      `,
            contact: {
                name: 'Veggie E-Commerce Support',
                email: 'support@veggie-ecom.lk',
            },
        },
        servers: [
            {
                url: process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}/api`,
                description: process.env.NODE_ENV === 'production' ? 'Production Server' : 'Development Server',
            },
        ],
        components: {
            securitySchemes: {
                BearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'Firebase Auth ID Token',
                },
            },
        },
        tags: [
            { name: 'Auth', description: 'Authentication & User Management' },
            { name: 'Products', description: 'Product catalog & search' },
            { name: 'Categories', description: 'Product categories' },
            { name: 'Cart', description: 'Shopping cart operations' },
            { name: 'Orders', description: 'Order management' },
            { name: 'Payments', description: 'Payment processing' },
            { name: 'Delivery', description: 'Delivery scheduling & validation' },
            { name: 'Subscriptions', description: 'Subscription packages' },
            { name: 'Loyalty', description: 'Loyalty points system' },
            { name: 'Wishlist', description: 'Wishlist management' },
            { name: 'Reviews', description: 'Product reviews & ratings' },
            { name: 'Recipes', description: 'Recipe suggestions' },
            { name: 'Combos', description: 'Combo deals & bundles' },
            { name: 'Admin', description: 'Admin dashboard operations' },
            { name: 'Notifications', description: 'Push notifications & alerts' },
            { name: 'Driver', description: 'Driver delivery dashboard' },
        ],
    },
    apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
