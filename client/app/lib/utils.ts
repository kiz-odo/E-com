export function formatPrice(amount: number): string {
  // Manual formatting to avoid hydration mismatch caused by
  // Intl.NumberFormat producing different whitespace on server vs client.
  const fixed = amount.toFixed(2);
  const [whole, decimal] = fixed.split('.');
  const formatted = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `Rs. ${formatted}.${decimal}`;
}

export function formatPriceSi(amount: number): string {
  return new Intl.NumberFormat('si-LK', {
    style: 'currency',
    currency: 'LKR',
  })
    .format(amount)
    .replace('LKR', 'රු. ')
    .replace(/[\u00A0\u202F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PRODUCT_IMAGE_FALLBACK = '/hero/hero-vegetables.jpg';

export function resolveProductImageUrl(imageUrl?: string | null): string {
  const normalized = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  if (!normalized) return PRODUCT_IMAGE_FALLBACK;

  if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
    return normalized;
  }

  if (normalized.startsWith('/')) {
    return normalized;
  }

  return `/${normalized}`;
}

export function getProductEmoji(categoryName: string): string {
  const map: Record<string, string> = {
    'vegetables': '🥬',
    'fruits': '🍎',
    'leafy greens': '🥦',
    'roots': '🥕',
    'spices': '🌶️',
    'dairy': '🥛',
  };
  return map[categoryName.toLowerCase()] || '📦';
}

export function getCategoryEmoji(categoryName: string): string {
  return getProductEmoji(categoryName);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(new Date(date));
}

export function timeAgo(date: string | Date): string {
  const count = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
  if (count < 60) return `${count}s ago`;
  const minutes = Math.floor(count / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

export function getOrderStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'pending': return 'bg-yellow-100 text-yellow-800';
    case 'confirmed': return 'bg-blue-100 text-blue-800';
    case 'processing': return 'bg-purple-100 text-purple-800';
    case 'out_for_delivery': return 'bg-orange-100 text-orange-800';
    case 'delivered': return 'bg-green-100 text-green-800';
    case 'cancelled': return 'bg-red-100 text-red-800';
    default: return 'bg-gray-100 text-gray-800';
  }
}

export function getOrderStatusLabel(status: string, lang: 'en' | 'si'): string {
  const labels = {
    pending: { en: 'Pending', si: 'පොරොත්තු' },
    confirmed: { en: 'Confirmed', si: 'තහවුරු කර ඇත' },
    processing: { en: 'Processing', si: 'සකසමින්' },
    out_for_delivery: { en: 'Out for Delivery', si: 'බෙදා හැරීමට පිටත් වී ඇත' },
    delivered: { en: 'Delivered', si: 'බෙදා හැර ඇත' },
    cancelled: { en: 'Cancelled', si: 'අවලංගුයි' }
  };
  return labels[status.toLowerCase() as keyof typeof labels]?.[lang] || status;
}
