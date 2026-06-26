import { Router } from 'express';
import multer from 'multer';
import * as productController from '../controllers/product.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { cacheMiddleware } from '../middleware/cache';
import { validateImageUpload } from '../middleware/fileUpload';
import {
	createProductSchema,
	updateProductSchema,
	updateStockSchema,
} from '../validators/schemas';

const router = Router();
const upload = multer({
	storage: multer.memoryStorage(),
	limits: {
		fileSize: 5 * 1024 * 1024,
	},
});

/**
 * @swagger
 * /products:
 *   get:
 *     tags: [Products]
 *     summary: Get all products with filtering
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category ID
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [organic, normal]
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: badge
 *         schema:
 *           type: string
 *           enum: [today_fresh, new_arrival, price_drop, best_seller, limited]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Bilingual search (English or Sinhala)
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [price, name, createdAt]
 *           default: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: Products retrieved with pagination
 */
router.get('/', cacheMiddleware(120), productController.getProducts);

/**
 * @swagger
 * /products/search:
 *   get:
 *     tags: [Products]
 *     summary: Search products (bilingual - Sinhala/English)
 *     description: "Search by English name (e.g., 'Eggplant') or Sinhala (e.g., 'වම්බටු')"
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: "Search query - supports English and Sinhala"
 *         example: "wambatu"
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [en, si]
 *           default: en
 *     responses:
 *       200:
 *         description: Search results
 */
router.get('/search', cacheMiddleware(60), productController.searchProducts);

/**
 * @swagger
 * /products/upload-image:
 *   post:
 *     tags: [Products]
 *     summary: Upload product image (Admin)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Image uploaded successfully
 */
router.post(
	'/upload-image',
	authenticate,
	requireAdmin,
	upload.single('file'),
	validateImageUpload,
	productController.uploadProductImage,
);

/**
 * @swagger
 * /products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Get product by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product details
 *       404:
 *         description: Product not found
 */
router.get('/:id', cacheMiddleware(120), productController.getProductById);

/**
 * @swagger
 * /products:
 *   post:
 *     tags: [Products]
 *     summary: Create a new product (Admin)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name_en, name_si, categoryId, type, basePrice, weightOptions, stock]
 *             properties:
 *               name_en:
 *                 type: string
 *                 example: Carrot
 *               name_si:
 *                 type: string
 *                 example: කැරට්
 *               description_en:
 *                 type: string
 *                 example: Fresh organic carrots
 *               description_si:
 *                 type: string
 *                 example: නැවුම් කාබනික කැරට්
 *               categoryId:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [organic, normal]
 *               basePrice:
 *                 type: number
 *                 example: 350
 *               weightOptions:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     weight:
 *                       type: string
 *                       example: "500g"
 *                     price:
 *                       type: number
 *                       example: 175
 *                     unit:
 *                       type: string
 *                       enum: [g, kg]
 *               stock:
 *                 type: number
 *                 example: 100
 *               badges:
 *                 type: array
 *                 items:
 *                   type: string
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Product created
 */
router.post('/', authenticate, requireAdmin, validateSchema(createProductSchema), productController.createProduct);

/**
 * @swagger
 * /products/bulk-import:
 *   post:
 *     tags: [Products]
 *     summary: Bulk import products from CSV text or a JSON array (Admin)
 *     description: >
 *       Provide either a raw `csv` string (with a header row) or a `products`
 *       array. Validation is all-or-nothing — if any row is invalid the entire
 *       import is rejected. CSV list columns (badges, images) are pipe-separated.
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               csv:
 *                 type: string
 *                 example: "name_en,name_si,categoryId,basePrice,stock\nCarrot,කැරට්,veg1,350,100"
 *               products:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Products imported
 *       400:
 *         description: Validation failed (no products imported)
 */
router.post('/bulk-import', authenticate, requireAdmin, productController.bulkImportProducts);

/**
 * @swagger
 * /products/{id}:
 *   put:
 *     tags: [Products]
 *     summary: Update a product (Admin)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name_en:
 *                 type: string
 *               name_si:
 *                 type: string
 *               basePrice:
 *                 type: number
 *               stock:
 *                 type: number
 *               badges:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Product updated
 */
router.put('/:id', authenticate, requireAdmin, validateSchema(updateProductSchema), productController.updateProduct);

/**
 * @swagger
 * /products/{id}:
 *   delete:
 *     tags: [Products]
 *     summary: Delete a product (Admin - soft delete)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product deleted
 */
router.delete('/:id', authenticate, requireAdmin, productController.deleteProduct);

/**
 * @swagger
 * /products/{id}/stock:
 *   patch:
 *     tags: [Products]
 *     summary: Quick update stock/price (Admin - Inline editing)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               stock:
 *                 type: number
 *                 example: 50
 *               basePrice:
 *                 type: number
 *                 example: 400
 *     responses:
 *       200:
 *         description: Stock updated
 */
router.patch('/:id/stock', authenticate, requireAdmin, validateSchema(updateStockSchema), productController.updateStock);

export default router;
