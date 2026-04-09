import { Request, Response, NextFunction } from 'express';

/**
 * Prometheus-compatible metrics middleware.
 * Exposes /metrics endpoint for Prometheus scraping.
 * Tracks: HTTP request duration, request count, active connections, error rates.
 */

interface MetricsBucket {
    count: number;
    sum: number;
    errors: number;
}

const metrics: Record<string, MetricsBucket> = {};
const statusCounts: Record<string, number> = {};

let totalRequests = 0;
let activeConnections = 0;
let startTime = Date.now();

/**
 * Middleware to collect request metrics.
 */
export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
    const start = process.hrtime.bigint();
    activeConnections++;

    res.on('finish', () => {
        activeConnections--;
        const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
        const route = req.route?.path || req.path;
        const method = req.method;
        const statusCode = res.statusCode;
        const key = `${method} ${route}`;

        if (!metrics[key]) {
            metrics[key] = { count: 0, sum: 0, errors: 0 };
        }

        metrics[key].count++;
        metrics[key].sum += durationMs;
        if (statusCode >= 400) metrics[key].errors++;

        totalRequests++;

        const statusKey = `${Math.floor(statusCode / 100)}xx`;
        statusCounts[statusKey] = (statusCounts[statusKey] || 0) + 1;
    });

    next();
}

/**
 * Prometheus /metrics endpoint handler.
 */
export function metricsEndpoint(_req: Request, res: Response): void {
    const lines: string[] = [];
    const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);

    // HELP and TYPE declarations
    lines.push('# HELP http_requests_total Total number of HTTP requests');
    lines.push('# TYPE http_requests_total counter');
    lines.push(`http_requests_total ${totalRequests}`);

    lines.push('# HELP http_active_connections Current active connections');
    lines.push('# TYPE http_active_connections gauge');
    lines.push(`http_active_connections ${activeConnections}`);

    lines.push('# HELP process_uptime_seconds Process uptime in seconds');
    lines.push('# TYPE process_uptime_seconds gauge');
    lines.push(`process_uptime_seconds ${uptimeSeconds}`);

    // Memory metrics
    const mem = process.memoryUsage();
    lines.push('# HELP process_memory_rss_bytes Resident Set Size');
    lines.push('# TYPE process_memory_rss_bytes gauge');
    lines.push(`process_memory_rss_bytes ${mem.rss}`);

    lines.push('# HELP process_memory_heap_used_bytes Heap used');
    lines.push('# TYPE process_memory_heap_used_bytes gauge');
    lines.push(`process_memory_heap_used_bytes ${mem.heapUsed}`);

    lines.push('# HELP process_memory_heap_total_bytes Heap total');
    lines.push('# TYPE process_memory_heap_total_bytes gauge');
    lines.push(`process_memory_heap_total_bytes ${mem.heapTotal}`);

    // HTTP status code counts
    lines.push('# HELP http_responses_total Total responses by status code class');
    lines.push('# TYPE http_responses_total counter');
    for (const [status, count] of Object.entries(statusCounts)) {
        lines.push(`http_responses_total{status="${status}"} ${count}`);
    }

    // Per-route metrics
    lines.push('# HELP http_request_duration_ms Request duration in milliseconds');
    lines.push('# TYPE http_request_duration_ms summary');
    lines.push('# HELP http_request_errors_total Request errors per route');
    lines.push('# TYPE http_request_errors_total counter');

    for (const [route, bucket] of Object.entries(metrics)) {
        const avgMs = bucket.count > 0 ? (bucket.sum / bucket.count).toFixed(2) : '0';
        const safeRoute = route.replace(/"/g, '\\"');
        lines.push(`http_request_duration_ms{route="${safeRoute}",quantile="avg"} ${avgMs}`);
        lines.push(`http_request_duration_ms_count{route="${safeRoute}"} ${bucket.count}`);
        lines.push(`http_request_errors_total{route="${safeRoute}"} ${bucket.errors}`);
    }

    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.send(lines.join('\n') + '\n');
}

/**
 * Get metrics as JSON (for admin dashboard).
 */
export function getMetricsJson(): {
    totalRequests: number;
    activeConnections: number;
    uptimeSeconds: number;
    memory: { rss: number; heapUsed: number; heapTotal: number };
    statusCounts: Record<string, number>;
    topRoutes: { route: string; count: number; avgMs: number; errors: number }[];
} {
    const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);
    const mem = process.memoryUsage();

    const topRoutes = Object.entries(metrics)
        .map(([route, bucket]) => ({
            route,
            count: bucket.count,
            avgMs: bucket.count > 0 ? Math.round(bucket.sum / bucket.count) : 0,
            errors: bucket.errors,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 20);

    return {
        totalRequests,
        activeConnections,
        uptimeSeconds,
        memory: {
            rss: Math.round(mem.rss / 1024 / 1024),
            heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
            heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
        },
        statusCounts,
        topRoutes,
    };
}

/**
 * Reset all metrics (for testing).
 */
export function resetMetrics(): void {
    Object.keys(metrics).forEach(k => delete metrics[k]);
    Object.keys(statusCounts).forEach(k => delete statusCounts[k]);
    totalRequests = 0;
    activeConnections = 0;
    startTime = Date.now();
}
