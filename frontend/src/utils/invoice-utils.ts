import type { InvoiceItem } from '../types';

export const calculateInvoice = (items: InvoiceItem[], rgPercentage: number = 3.0, tvaPercentage: number = 20.0) => {
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const rgBase = items
    .filter((item) => item.rg)
    .reduce((sum, item) => sum + item.total, 0);
  
  const taxRegional = rgBase * (rgPercentage / 100);

  const tva20Base = items
    .filter((item) => item.taxable && !item.tva_10)
    .reduce((sum, item) => sum + item.total, 0);
  const tva10Base = items
    .filter((item) => item.taxable && item.tva_10)
    .reduce((sum, item) => sum + item.total, 0);

  const tva = tva20Base * (tvaPercentage / 100);
  const tva_10 = tva10Base * 0.10;
  const totalTTC = subtotal + taxRegional + tva + tva_10;

  return {
    subtotal,
    taxRegional,
    tva,
    tva_10,
    totalTTC,
  };
};

export const generateInvoiceNumber = (lastNumber: string): string => {
  const num = parseInt(lastNumber) + 1;
  return String(num).padStart(11, '0');
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    minimumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (date: string): string => {
  return new Date(date).toLocaleDateString('fr-MA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};
