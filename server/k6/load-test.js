import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend } from 'k6/metrics';

/**
 * k6 Load Test for Veggie E-Commerce API
 *
 * Run: k6 run server/k6/load-test.js
 * Or with options: k6 run --vus 50 --duration 5m server/k6/load-test.js
 */

const BASE_URL = __ENV.API_URL || 'http://localhost:5000/api';

// Custom metrics
const errorRate = new Rate('error_rate');
const productListDuration = new Trend('product_list_duration');
const orderCreateDuration = new Trend('order_create_duration');

export const options = {
    stages: [
        { duration: '1m', target: 10 },   // Ramp up to 10 users
        { duration: '3m', target: 50 },   // Stay at 50 users
        { duration: '2m', target: 100 },  // Spike to 100 users
        { duration: '3m', target: 50 },   // Back to 50
        { duration: '1m', target: 0 },    // Ramp down
    ],
    thresholds: {
        http_req_duration: ['p(95)<2000'],     // 95% of requests under 2s
        http_req_failed: ['rate<0.05'],        // Error rate < 5%
        error_rate: ['rate<0.1'],              // Custom error rate < 10%
        product_list_duration: ['p(95)<1500'], // Product list under 1.5s
    },
};

// Health check
function healthCheck() {
    const res = http.get(`${BASE_URL}/health`);
    check(res, {
        'health check status 200': (r) => r.status === 200,
        'health check has version': (r) => JSON.parse(r.body).version !== undefined,
    });
}

// Browse products (most common user action)
function browseProducts() {
    group('Browse Products', () => {
        // List products
        let res = http.get(`${BASE_URL}/products?page=1&limit=20`);
        productListDuration.add(res.timings.duration);
        const success = check(res, {
            'products list 200': (r) => r.status === 200,
            'products has data': (r) => JSON.parse(r.body).data !== undefined,
        });
        errorRate.add(!success);

        // Get categories
        res = http.get(`${BASE_URL}/categories`);
        check(res, { 'categories 200': (r) => r.status === 200 });

        // Filter by category
        res = http.get(`${BASE_URL}/products?category=vegetables&page=1&limit=10`);
        check(res, { 'filtered products 200': (r) => r.status === 200 });

        // Search
        res = http.get(`${BASE_URL}/products?search=tomato`);
        check(res, { 'search 200': (r) => r.status === 200 });

        sleep(1);
    });
}

// Browse combos and recipes
function browseDeals() {
    group('Browse Deals', () => {
        const res = http.get(`${BASE_URL}/combos`);
        check(res, { 'combos 200': (r) => r.status === 200 });

        const recipesRes = http.get(`${BASE_URL}/recipes`);
        check(recipesRes, { 'recipes 200': (r) => r.status === 200 });

        sleep(0.5);
    });
}

// Simulate authenticated user flow
function authenticatedFlow() {
    const token = __ENV.TEST_TOKEN || 'dev-user-001';
    const headers = { Authorization: `Bearer ${token}` };

    group('Cart Operations', () => {
        // Get cart
        let res = http.get(`${BASE_URL}/cart`, { headers });
        check(res, { 'get cart': (r) => r.status === 200 || r.status === 404 });

        // Add to cart
        res = http.post(`${BASE_URL}/cart/add`, JSON.stringify({
            productId: 'test-product-1',
            quantity: 2,
            weight: '500g',
        }), { headers: { ...headers, 'Content-Type': 'application/json' } });

        sleep(0.5);
    });

    group('Order History', () => {
        const res = http.get(`${BASE_URL}/orders?page=1&limit=10`, { headers });
        check(res, { 'order history': (r) => r.status === 200 });
        sleep(0.5);
    });
}

export default function () {
    // Weighted test scenarios (simulating real traffic patterns)
    const scenario = Math.random();

    if (scenario < 0.05) {
        healthCheck();
    } else if (scenario < 0.55) {
        browseProducts(); // 50% of traffic
    } else if (scenario < 0.70) {
        browseDeals(); // 15% of traffic
    } else {
        authenticatedFlow(); // 30% of traffic
    }

    sleep(Math.random() * 2 + 0.5); // 0.5-2.5s between requests
}

export function handleSummary(data) {
    return {
        'stdout': textSummary(data, { indent: '  ', enableColors: true }),
    };
}

function textSummary(data, opts) {
    // k6 provides this automatically
    return '';
}
