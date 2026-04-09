import PDFDocument from 'pdfkit';
import { Readable } from 'stream';

interface InvoiceData {
    invoiceNumber: string;
    date: string;
    customerName: string;
    customerPhone: string;
    deliveryAddress: {
        addressLine1: string;
        addressLine2?: string;
        city: string;
        postalCode: string;
    };
    items: Array<{
        productName_en: string;
        quantity: number;
        weight: string;
        unitPrice: number;
        totalPrice: number;
    }>;
    subtotal: number;
    deliveryFee: number;
    discount: number;
    loyaltyDiscount: number;
    totalAmount: number;
    paymentMethod: string;
    paymentStatus: string;
}

/**
 * Generate PDF invoice buffer
 */
export async function generateInvoicePDF(invoice: InvoiceData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 50 });
            const buffers: Buffer[] = [];

            doc.on('data', (chunk: Buffer) => buffers.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(buffers)));
            doc.on('error', reject);

            // Header
            doc
                .fontSize(28)
                .fillColor('#16a34a')
                .text('🥬 Veggie', 50, 50)
                .fontSize(10)
                .fillColor('#666666')
                .text(process.env.COMPANY_ADDRESS || 'Colombo, Sri Lanka', 50, 85)
                .text(process.env.COMPANY_EMAIL || 'info@veggie.lk', 50, 98)
                .text(process.env.COMPANY_PHONE || '+94 77 123 4567', 50, 111);

            // Invoice Title
            doc
                .fontSize(20)
                .fillColor('#000000')
                .text('INVOICE', 400, 50, { align: 'right' })
                .fontSize(10)
                .fillColor('#666666')
                .text(invoice.invoiceNumber, 400, 78, { align: 'right' })
                .text(new Date(invoice.date).toLocaleDateString('en-GB'), 400, 93, { align: 'right' });

            // Customer Details
            doc
                .fontSize(12)
                .fillColor('#000000')
                .text('Bill To:', 50, 150)
                .fontSize(10)
                .fillColor('#333333')
                .text(invoice.customerName, 50, 168)
                .text(invoice.customerPhone, 50, 183)
                .text(`${invoice.deliveryAddress.addressLine1}`, 50, 198)
                .text(`${invoice.deliveryAddress.city} ${invoice.deliveryAddress.postalCode}`, 50, 213);

            // Payment Status Badge
            const statusColor = invoice.paymentStatus === 'completed' ? '#16a34a' : '#f59e0b';
            doc
                .roundedRect(400, 150, 140, 25, 5)
                .fillAndStroke(statusColor, statusColor)
                .fillColor('#ffffff')
                .fontSize(10)
                .text(
                    `Payment: ${invoice.paymentStatus.toUpperCase()}`,
                    405,
                    159,
                    { align: 'center', width: 130 }
                );

            // Table Header
            const tableTop = 260;
            doc
                .fillColor('#000000')
                .fontSize(10)
                .text('Item', 50, tableTop, { width: 200, continued: false })
                .text('Qty', 250, tableTop, { width: 50 })
                .text('Weight', 300, tableTop, { width: 70 })
                .text('Price', 370, tableTop, { width: 80 })
                .text('Total', 450, tableTop, { width: 100, align: 'right' });

            doc
                .strokeColor('#cccccc')
                .lineWidth(1)
                .moveTo(50, tableTop + 18)
                .lineTo(550, tableTop + 18)
                .stroke();

            // Table Rows
            let yPosition = tableTop + 30;
            invoice.items.forEach((item, _index) => {
                if (yPosition > 700) {
                    doc.addPage();
                    yPosition = 50;
                }

                doc
                    .fillColor('#333333')
                    .fontSize(9)
                    .text(item.productName_en, 50, yPosition, { width: 200 })
                    .text(item.quantity.toString(), 250, yPosition, { width: 50 })
                    .text(item.weight, 300, yPosition, { width: 70 })
                    .text(`Rs. ${item.unitPrice.toFixed(2)}`, 370, yPosition, { width: 80 })
                    .text(`Rs. ${item.totalPrice.toFixed(2)}`, 450, yPosition, { width: 100, align: 'right' });

                yPosition += 25;
            });

            // Totals Section
            yPosition += 20;
            doc
                .strokeColor('#cccccc')
                .lineWidth(1)
                .moveTo(350, yPosition)
                .lineTo(550, yPosition)
                .stroke();

            yPosition += 15;
            const totals = [
                { label: 'Subtotal', value: invoice.subtotal },
                { label: 'Delivery Fee', value: invoice.deliveryFee },
            ];

            if (invoice.discount > 0) {
                totals.push({ label: 'Discount', value: -invoice.discount });
            }
            if (invoice.loyaltyDiscount > 0) {
                totals.push({ label: 'Loyalty Points Discount', value: -invoice.loyaltyDiscount });
            }

            totals.forEach((item) => {
                doc
                    .fillColor('#333333')
                    .fontSize(10)
                    .text(item.label, 350, yPosition, { width: 100 })
                    .text(`Rs. ${Math.abs(item.value).toFixed(2)}`, 450, yPosition, { width: 100, align: 'right' });
                yPosition += 18;
            });

            // Grand Total
            doc
                .strokeColor('#000000')
                .lineWidth(2)
                .moveTo(350, yPosition)
                .lineTo(550, yPosition)
                .stroke();

            yPosition += 10;
            doc
                .fillColor('#000000')
                .fontSize(14)
                .font('Helvetica-Bold')
                .text('TOTAL', 350, yPosition, { width: 100 })
                .text(`Rs. ${invoice.totalAmount.toFixed(2)}`, 450, yPosition, { width: 100, align: 'right' });

            // Footer
            doc
                .fontSize(8)
                .fillColor('#999999')
                .font('Helvetica')
                .text(
                    'Thank you for your order! For any queries, contact us at info@veggie.lk',
                    50,
                    750,
                    { align: 'center', width: 500 }
                );

            doc.end();
        } catch (error) {
            reject(error);
        }
    });
}

/**
 * Convert buffer to readable stream (for HTTP response)
 */
export function bufferToStream(buffer: Buffer): Readable {
    const readable = new Readable();
    readable._read = () => { }; // _read is required but we can make it a no-op
    readable.push(buffer);
    readable.push(null);
    return readable;
}
