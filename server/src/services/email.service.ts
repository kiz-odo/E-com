import logger from '../config/logger';

/**
 * Email Service using Nodemailer.
 * Supports SMTP (SendGrid, Gmail, custom SMTP) for transactional emails.
 *
 * Environment variables:
 * - SMTP_HOST (default: smtp.sendgrid.net)
 * - SMTP_PORT (default: 587)
 * - SMTP_USER
 * - SMTP_PASS
 * - SMTP_FROM (default: noreply@veggie-ecom.lk)
 * - SMTP_FROM_NAME (default: Veggie E-Commerce)
 */

interface EmailOptions {
    to: string;
    subject: string;
    html: string;
    text?: string;
}

interface EmailResult {
    success: boolean;
    messageId?: string;
    error?: string;
}

type MailTransport = {
    verify: (...args: unknown[]) => unknown;
    sendMail: (options: {
        from: string;
        to: string;
        subject: string;
        html: string;
        text: string;
    }) => Promise<{ messageId: string }>;
};

type OrderEmailItem = {
    productName_en: string;
    quantity: number;
    weight: string;
    totalPrice?: number;
};

type OrderEmailPayload = {
    id: string;
    items?: OrderEmailItem[];
    deliverySlot?: { date?: string; slot?: string };
    subtotal?: number;
    deliveryFee?: number;
    loyaltyPointsDiscount?: number;
    totalAmount?: number;
    paymentMethod?: string;
    loyaltyPointsEarned?: number;
};

const SMTP_CONFIG = {
    host: process.env.SMTP_HOST || 'smtp.sendgrid.net',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'noreply@veggie-ecom.lk',
    fromName: process.env.SMTP_FROM_NAME || 'Veggie E-Commerce',
};

let transporter: MailTransport | null = null;

async function getTransporter(): Promise<MailTransport | null> {
    if (transporter) return transporter;

    if (!SMTP_CONFIG.user || !SMTP_CONFIG.pass) {
        logger.warn('Email: SMTP credentials not configured. Emails will be logged only.');
        return null;
    }

    try {
        const nodemailer = await import('nodemailer');
        const createdTransport = nodemailer.createTransport({
            host: SMTP_CONFIG.host,
            port: SMTP_CONFIG.port,
            secure: SMTP_CONFIG.port === 465,
            auth: {
                user: SMTP_CONFIG.user,
                pass: SMTP_CONFIG.pass,
            },
        });
        transporter = createdTransport as unknown as MailTransport;
        await Promise.resolve(transporter.verify());
        logger.info('Email: SMTP transporter verified');
        return transporter;
    } catch (error: unknown) {
        logger.error('Email: Failed to create transporter', {
            error: error instanceof Error ? error.message : String(error),
        });
        return null;
    }
}

/**
 * Send an email. Falls back to logging if SMTP is not configured.
 */
export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
    const transport = await getTransporter();

    if (!transport) {
        logger.info('Email (dry-run):', { to: options.to, subject: options.subject });
        return { success: true, messageId: 'dry-run' };
    }

    try {
        const info = await transport.sendMail({
            from: `"${SMTP_CONFIG.fromName}" <${SMTP_CONFIG.from}>`,
            to: options.to,
            subject: options.subject,
            html: options.html,
            text: options.text || options.html.replace(/<[^>]*>/g, ''),
        });

        logger.info('Email sent', { to: options.to, subject: options.subject, messageId: info.messageId });
        return { success: true, messageId: info.messageId };
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Email: Failed to send', { to: options.to, error: message });
        return { success: false, error: message };
    }
}

// ─── Email Templates ────────────────────────────────────────────────

function baseTemplate(content: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; }
        .header { background: #16a34a; color: #fff; padding: 24px; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; }
        .body { padding: 24px; color: #333; line-height: 1.6; }
        .footer { padding: 16px 24px; background: #f9f9f9; text-align: center; font-size: 12px; color: #999; }
        .btn { display: inline-block; padding: 12px 24px; background: #16a34a; color: #fff; text-decoration: none; border-radius: 6px; margin: 16px 0; }
        .order-table { width: 100%; border-collapse: collapse; margin: 16px 0; }
        .order-table th, .order-table td { padding: 8px 12px; text-align: left; border-bottom: 1px solid #eee; }
        .order-table th { background: #f9f9f9; font-weight: 600; }
        .total-row { font-weight: 700; font-size: 16px; }
        .status-badge { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; }
        .status-pending { background: #fef3c7; color: #92400e; }
        .status-confirmed { background: #dbeafe; color: #1e40af; }
        .status-delivered { background: #d1fae5; color: #065f46; }
        .status-cancelled { background: #fee2e2; color: #991b1b; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Veggie E-Commerce</h1>
        </div>
        <div class="body">
            ${content}
        </div>
        <div class="footer">
            <p>Veggie E-Commerce - Fresh vegetables delivered to your doorstep</p>
            <p>This is an automated email. Please do not reply.</p>
        </div>
    </div>
</body>
</html>`;
}

export async function sendOrderConfirmation(email: string, order: OrderEmailPayload): Promise<EmailResult> {
    const loyaltyPointsDiscount = order.loyaltyPointsDiscount ?? 0;
    const loyaltyPointsEarned = order.loyaltyPointsEarned ?? 0;
    const itemsHtml = (order.items || []).map((item) => `
        <tr>
            <td>${item.productName_en}</td>
            <td>${item.quantity} x ${item.weight}</td>
            <td>LKR ${(item.totalPrice || 0).toFixed(2)}</td>
        </tr>
    `).join('');

    const html = baseTemplate(`
        <h2>Order Confirmed!</h2>
        <p>Thank you for your order. Here are the details:</p>
        <p><strong>Order ID:</strong> ${order.id}</p>
        <p><strong>Delivery:</strong> ${order.deliverySlot?.date} (${order.deliverySlot?.slot})</p>

        <table class="order-table">
            <thead>
                <tr><th>Item</th><th>Qty</th><th>Price</th></tr>
            </thead>
            <tbody>
                ${itemsHtml}
                <tr>
                    <td colspan="2">Subtotal</td>
                    <td>LKR ${(order.subtotal || 0).toFixed(2)}</td>
                </tr>
                <tr>
                    <td colspan="2">Delivery Fee</td>
                    <td>LKR ${(order.deliveryFee || 0).toFixed(2)}</td>
                </tr>
                ${loyaltyPointsDiscount > 0 ? `
                <tr>
                    <td colspan="2">Loyalty Discount</td>
                    <td>-LKR ${loyaltyPointsDiscount.toFixed(2)}</td>
                </tr>` : ''}
                <tr class="total-row">
                    <td colspan="2">Total</td>
                    <td>LKR ${(order.totalAmount || 0).toFixed(2)}</td>
                </tr>
            </tbody>
        </table>

        <p><strong>Payment:</strong> ${order.paymentMethod?.toUpperCase()}</p>
        ${loyaltyPointsEarned > 0 ? `<p>You earned <strong>${loyaltyPointsEarned}</strong> loyalty points!</p>` : ''}
    `);

    return sendEmail({
        to: email,
        subject: `Order Confirmed - #${order.id?.slice(0, 8)}`,
        html,
    });
}

export async function sendOrderStatusUpdate(email: string, orderId: string, status: string): Promise<EmailResult> {
    const statusClass = `status-${status === 'out_for_delivery' ? 'confirmed' : status}`;
    const html = baseTemplate(`
        <h2>Order Status Update</h2>
        <p>Your order <strong>#${orderId.slice(0, 8)}</strong> status has been updated:</p>
        <p><span class="status-badge ${statusClass}">${status.replace(/_/g, ' ').toUpperCase()}</span></p>
        ${status === 'delivered' ? '<p>Thank you for shopping with us! We hope you enjoy your fresh vegetables.</p>' : ''}
        ${status === 'out_for_delivery' ? '<p>Your delivery driver is on the way. Please be available to receive your order.</p>' : ''}
        ${status === 'cancelled' ? '<p>Your order has been cancelled. If you used loyalty points, they have been refunded.</p>' : ''}
    `);

    return sendEmail({
        to: email,
        subject: `Order #${orderId.slice(0, 8)} - ${status.replace(/_/g, ' ').toUpperCase()}`,
        html,
    });
}

export async function sendPaymentConfirmation(email: string, orderId: string, amount: number, method: string): Promise<EmailResult> {
    const html = baseTemplate(`
        <h2>Payment Received</h2>
        <p>We have received your payment for order <strong>#${orderId.slice(0, 8)}</strong>.</p>
        <p><strong>Amount:</strong> LKR ${amount.toFixed(2)}</p>
        <p><strong>Method:</strong> ${method.replace(/_/g, ' ').toUpperCase()}</p>
        <p>Your order will be processed shortly.</p>
    `);

    return sendEmail({
        to: email,
        subject: `Payment Received - Order #${orderId.slice(0, 8)}`,
        html,
    });
}

export async function sendPasswordResetEmail(email: string, resetLink: string): Promise<EmailResult> {
    const html = baseTemplate(`
        <h2>Password Reset Request</h2>
        <p>We received a request to reset your password. Click the button below to set a new password:</p>
        <p style="text-align: center;">
            <a href="${resetLink}" class="btn">Reset Password</a>
        </p>
        <p>This link expires in 60 minutes.</p>
        <p>If you didn't request this, please ignore this email. Your password will remain unchanged.</p>
    `);

    return sendEmail({
        to: email,
        subject: 'Reset Your Password - Veggie E-Commerce',
        html,
    });
}

export async function sendVerificationEmail(email: string, verificationLink: string): Promise<EmailResult> {
    const html = baseTemplate(`
        <h2>Verify Your Email</h2>
        <p>Thank you for registering with Veggie E-Commerce. Please verify your email address by clicking the button below:</p>
        <p style="text-align: center;">
            <a href="${verificationLink}" class="btn">Verify Email</a>
        </p>
        <p>This link expires in 60 minutes.</p>
        <p>If you didn't create an account, please ignore this email.</p>
    `);

    return sendEmail({
        to: email,
        subject: 'Verify Your Email - Veggie E-Commerce',
        html,
    });
}

export async function sendWelcomeEmail(email: string, name: string): Promise<EmailResult> {
    const html = baseTemplate(`
        <h2>Welcome, ${name}!</h2>
        <p>Thank you for joining Veggie E-Commerce. We deliver the freshest vegetables right to your doorstep.</p>
        <h3>What you can do:</h3>
        <ul>
            <li>Browse our fresh vegetable catalog</li>
            <li>Subscribe to weekly/monthly veggie boxes</li>
            <li>Earn loyalty points with every purchase</li>
            <li>Get exclusive deals and combo offers</li>
        </ul>
        <p>Happy shopping!</p>
    `);

    return sendEmail({
        to: email,
        subject: 'Welcome to Veggie E-Commerce!',
        html,
    });
}

export async function sendLowStockAlert(adminEmail: string, products: { name: string; stock: number }[]): Promise<EmailResult> {
    const rows = products.map(p => `<tr><td>${p.name}</td><td style="color: #dc2626; font-weight: 700;">${p.stock}</td></tr>`).join('');
    const html = baseTemplate(`
        <h2>Low Stock Alert</h2>
        <p>The following products are running low on stock:</p>
        <table class="order-table">
            <thead><tr><th>Product</th><th>Stock</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>
        <p>Please restock these items to avoid customer disappointment.</p>
    `);

    return sendEmail({
        to: adminEmail,
        subject: `Low Stock Alert - ${products.length} product(s)`,
        html,
    });
}
