/**
 * Currency, date, and number formatting utilities with first-class
 * support for Indian Rupee (INR) numbering systems (Lakhs/Crores).
 */

export function formatCurrency(
  amount: number,
  currency: 'INR' | 'USD' | 'EUR' | 'GBP' = 'INR',
  privacyMode: boolean = false
): string {
  if (privacyMode) {
    const symbolMap: Record<string, string> = {
      INR: '₹',
      USD: '$',
      EUR: '€',
      GBP: '£',
    };
    return `${symbolMap[currency] || '₹'} ••••••`;
  }

  const localeMap: Record<string, string> = {
    INR: 'en-IN',
    USD: 'en-US',
    EUR: 'de-DE',
    GBP: 'en-GB',
  };

  const locale = localeMap[currency] || 'en-IN';

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompactCurrency(
  amount: number,
  currency: 'INR' | 'USD' | 'EUR' | 'GBP' = 'INR',
  privacyMode: boolean = false
): string {
  if (privacyMode) return '••••';

  const symbolMap: Record<string, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
  };
  const sym = symbolMap[currency] || '₹';

  if (currency === 'INR') {
    const absVal = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';

    if (absVal >= 10000000) {
      // Crores
      return `${sign}${sym}${(absVal / 10000000).toFixed(2)} Cr`;
    } else if (absVal >= 100000) {
      // Lakhs
      return `${sign}${sym}${(absVal / 100000).toFixed(2)} L`;
    } else if (absVal >= 1000) {
      // Thousands
      return `${sign}${sym}${(absVal / 1000).toFixed(1)}k`;
    }
    return `${sign}${sym}${absVal.toFixed(0)}`;
  }

  // Western compact formatting for USD/EUR/GBP
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount);
}

export function formatDate(
  dateString: string,
  format: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD' = 'DD/MM/YYYY'
): string {
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    if (format === 'MM/DD/YYYY') {
      return `${month}/${day}/${year}`;
    } else if (format === 'YYYY-MM-DD') {
      return `${year}-${month}-${day}`;
    }
    return `${day}/${month}/${year}`;
  } catch {
    return dateString;
  }
}

export function formatRelativeDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    // Reset time portions for day comparison
    const dOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const nowOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffTime = dOnly.getTime() - nowOnly.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === -1) return 'Yesterday';
    if (diffDays > 1 && diffDays <= 7) return `In ${diffDays} days`;
    if (diffDays < -1 && diffDays >= -7) return `${Math.abs(diffDays)} days ago`;

    return formatDate(dateString, 'DD/MM/YYYY');
  } catch {
    return dateString;
  }
}

export function formatPercentage(val: number): string {
  return `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`;
}
