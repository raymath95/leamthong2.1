export interface ShopData {
  id: string;
  shopName: string;
  region: number;
  formulaFertilizer: number;
  primaryFertilizer: number;
  calculatedPrimaryFertilizer: number;
  totalSales: number;
}

export interface RawShopData {
  shopName: string;
  region: number;
  formulaFertilizer: number;
  primaryFertilizer: number;
}

// Key is year, nested key is month name e.g., { "2024": { "มกราคม": [...] } }
export type AllSalesData = Record<string, Record<string, ShopData[]>>;

export type SortOrder = 'asc' | 'desc';

export type ComparisonPeriod = 'previousMonth' | 'last3Months' | 'last6Months' | 'sameMonthLastYear';

export interface Notification {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning';
}