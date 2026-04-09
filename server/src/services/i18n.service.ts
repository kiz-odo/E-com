import logger from '../config/logger';

/**
 * Internationalization (i18n) Service
 * Supports English (en) and Sinhala (si) translations with variable interpolation.
 */

export type Language = 'en' | 'si';

const translations: Record<Language, Record<string, Record<string, string>>> = {
    en: {
        order: {
            confirmation: 'Your order #{orderId} has been placed successfully!',
            statusUpdate: 'Your order #{orderId} status changed to {status}',
            cancelled: 'Your order #{orderId} has been cancelled',
            delivered: 'Your order #{orderId} has been delivered. Thank you!',
            processing: 'Your order #{orderId} is being prepared',
            outForDelivery: 'Your order #{orderId} is out for delivery!',
        },
        payment: {
            received: 'Payment of LKR {amount} received for order #{orderId}',
            failed: 'Payment failed for order #{orderId}. Please try again.',
            refunded: 'Refund of LKR {amount} processed for order #{orderId}',
            pending: 'Payment pending for order #{orderId}. Please complete payment.',
        },
        delivery: {
            assigned: 'Delivery driver {driverName} has been assigned to your order #{orderId}',
            onTheWay: 'Your order is on the way! Estimated arrival: {time}',
            completed: 'Your order has been delivered. Enjoy your fresh vegetables!',
            slotReminder: 'Reminder: Your delivery is scheduled for {slot} on {date}',
        },
        auth: {
            welcome: 'Welcome to Veggie E-Commerce, {name}!',
            passwordReset: 'Click the link to reset your password. This link expires in {expiry} minutes.',
            emailVerification: 'Please verify your email address to complete your registration.',
            accountDeactivated: 'Your account has been deactivated. Contact support for help.',
        },
        stock: {
            lowAlert: 'Low stock alert: {productName} has only {count} units left',
            outOfStock: '{productName} is now out of stock',
            restocked: '{productName} is back in stock!',
        },
        loyalty: {
            earned: 'You earned {points} loyalty points from order #{orderId}!',
            redeemed: 'You redeemed {points} loyalty points on order #{orderId}',
            balance: 'Your loyalty points balance: {balance}',
        },
        subscription: {
            renewed: 'Your {type} subscription has been renewed. Next delivery: {date}',
            expiring: 'Your subscription expires on {date}. Renew to keep getting fresh deliveries!',
            cancelled: 'Your subscription has been cancelled.',
        },
        referral: {
            invite: '{name} invites you to try Veggie E-Commerce! Use code {code} for {discount}% off.',
            reward: 'Great news! {friendName} used your referral. You earned {points} bonus points!',
        },
        cart: {
            abandoned: 'You have {itemCount} item(s) worth LKR {total} in your cart. Complete your order for fresh delivery!',
        },
    },
    si: {
        order: {
            confirmation: 'ඔබේ ඇණවුම #{orderId} සාර්ථකව තබා ඇත!',
            statusUpdate: 'ඔබේ ඇණවුම #{orderId} තත්ත්වය {status} ලෙස වෙනස් විය',
            cancelled: 'ඔබේ ඇණවුම #{orderId} අවලංගු කර ඇත',
            delivered: 'ඔබේ ඇණවුම #{orderId} බෙදා හැර ඇත. ස්තූතියි!',
            processing: 'ඔබේ ඇණවුම #{orderId} සකස් කරමින් පවතී',
            outForDelivery: 'ඔබේ ඇණවුම #{orderId} බෙදාහැරීම සඳහා පිටත් වී ඇත!',
        },
        payment: {
            received: 'ඇණවුම #{orderId} සඳහා LKR {amount} ගෙවීම ලැබුණි',
            failed: 'ඇණවුම #{orderId} සඳහා ගෙවීම අසාර්ථක විය. කරුණාකර නැවත උත්සාහ කරන්න.',
            refunded: 'ඇණවුම #{orderId} සඳහා LKR {amount} ආපසු ගෙවීම සකසා ඇත',
            pending: 'ඇණවුම #{orderId} සඳහා ගෙවීම ඉතිරිව ඇත. කරුණාකර ගෙවීම සම්පූර්ණ කරන්න.',
        },
        delivery: {
            assigned: 'බෙදාහැරීම් රියදුරු {driverName} ඔබේ ඇණවුම #{orderId} සඳහා පවරා ඇත',
            onTheWay: 'ඔබේ ඇණවුම පැමිණෙමින්! ඇස්තමේන්තු පැමිණීම: {time}',
            completed: 'ඔබේ ඇණවුම බෙදා හැර ඇත. ඔබේ නැවුම් එළවළු භුක්ති විඳින්න!',
            slotReminder: 'මතක් කිරීම: ඔබේ බෙදාහැරීම {date} දින {slot} සඳහා සැලසුම් කර ඇත',
        },
        auth: {
            welcome: 'Veggie E-Commerce වෙත සාදරයෙන් පිළිගනිමු, {name}!',
            passwordReset: 'ඔබේ මුරපදය යළි සැකසීමට සබැඳිය ක්ලික් කරන්න. මෙය මිනිත්තු {expiry}කින් කල් ඉකුත් වේ.',
            emailVerification: 'ඔබේ ලියාපදිංචිය සම්පූර්ණ කිරීමට කරුණාකර ඔබේ ඊමේල් ලිපිනය තහවුරු කරන්න.',
            accountDeactivated: 'ඔබේ ගිණුම අක්‍රිය කර ඇත. උදව් සඳහා සහාය සම්බන්ධ කරගන්න.',
        },
        stock: {
            lowAlert: 'අඩු තොග ඇඟවීම: {productName} සතුව ඒකක {count}ක් පමණි',
            outOfStock: '{productName} දැන් තොග අවසන්',
            restocked: '{productName} නැවත තොග ඇත!',
        },
        loyalty: {
            earned: 'ඇණවුම #{orderId} මගින් ඔබට loyalty ලකුණු {points}ක් ලැබුණි!',
            redeemed: 'ඇණවුම #{orderId} සඳහා ඔබ loyalty ලකුණු {points}ක් භාවිතා කළා',
            balance: 'ඔබේ loyalty ලකුණු ශේෂය: {balance}',
        },
        subscription: {
            renewed: 'ඔබේ {type} දායකත්වය අලුත් කර ඇත. ඊළඟ බෙදාහැරීම: {date}',
            expiring: 'ඔබේ දායකත්වය {date} දින කල් ඉකුත් වේ. නැවුම් බෙදාහැරීම් දිගටම ලබා ගැනීමට අලුත් කරන්න!',
            cancelled: 'ඔබේ දායකත්වය අවලංගු කර ඇත.',
        },
        referral: {
            invite: '{name} ඔබට Veggie E-Commerce අත්හදා බැලීමට ආරාධනා කරයි! {discount}% වට්ටමක් සඳහා කේතය {code} භාවිතා කරන්න.',
            reward: 'සුබ ආරංචි! {friendName} ඔබේ යොමු කිරීම භාවිතා කළා. ඔබට බෝනස් ලකුණු {points}ක් ලැබුණි!',
        },
        cart: {
            abandoned: 'ඔබේ කරත්තයේ භාණ්ඩ {itemCount}ක් ඇත (LKR {total}). නැවුම් බෙදාහැරීම සඳහා ඔබේ ඇණවුම සම්පූර්ණ කරන්න!',
        },
    },
};

// Order status translations
const statusTranslations: Record<Language, Record<string, string>> = {
    en: {
        pending: 'Pending',
        confirmed: 'Confirmed',
        processing: 'Processing',
        out_for_delivery: 'Out for Delivery',
        delivered: 'Delivered',
        cancelled: 'Cancelled',
    },
    si: {
        pending: 'පොරොත්තුවෙන්',
        confirmed: 'තහවුරු කරන ලදී',
        processing: 'සකස් කරමින්',
        out_for_delivery: 'බෙදාහැරීමට පිටත් වී ඇත',
        delivered: 'බෙදා හරින ලදී',
        cancelled: 'අවලංගු කරන ලදී',
    },
};

/**
 * Translate a key with variable interpolation.
 * Key format: 'category.key' e.g. 'order.confirmation'
 */
export function t(key: string, lang: Language = 'en', variables?: Record<string, string | number>): string {
    const [category, subKey] = key.split('.');
    if (!category || !subKey) {
        logger.warn('i18n: Invalid translation key', { key, lang });
        return key;
    }

    const translation = translations[lang]?.[category]?.[subKey];
    if (!translation) {
        // Fallback to English
        const fallback = translations.en?.[category]?.[subKey];
        if (!fallback) {
            logger.warn('i18n: Translation not found', { key, lang });
            return key;
        }
        return interpolate(fallback, variables);
    }

    return interpolate(translation, variables);
}

/**
 * Get raw translation string without interpolation.
 */
export function getTranslation(key: string, lang: Language = 'en'): string | null {
    const [category, subKey] = key.split('.');
    if (!category || !subKey) return null;
    return translations[lang]?.[category]?.[subKey] || null;
}

/**
 * Get both EN and SI translations for a key.
 */
export function getBilingual(key: string, variables?: Record<string, string | number>): { en: string; si: string } {
    return {
        en: t(key, 'en', variables),
        si: t(key, 'si', variables),
    };
}

/**
 * Translate order status.
 */
export function translateStatus(status: string, lang: Language = 'en'): string {
    return statusTranslations[lang]?.[status] || status;
}

/**
 * Format amount as LKR currency.
 */
export function formatCurrency(amount: number): string {
    return `LKR ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Format date in locale.
 */
export function formatDate(date: string | Date, lang: Language = 'en'): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    const locale = lang === 'si' ? 'si-LK' : 'en-LK';
    return d.toLocaleDateString(locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

/**
 * Get all supported languages.
 */
export function getSupportedLanguages(): Language[] {
    return ['en', 'si'];
}

/**
 * Replace {variable} placeholders with values.
 */
function interpolate(template: string, variables?: Record<string, string | number>): string {
    if (!variables) return template;
    return template.replace(/\{(\w+)\}/g, (_, key) => {
        return variables[key] !== undefined ? String(variables[key]) : `{${key}}`;
    });
}
