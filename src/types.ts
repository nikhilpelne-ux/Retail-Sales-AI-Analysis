export interface RetailRecord {
  id: string;
  week: string; // e.g., "Week 1", "Week 2", ...
  region: string; // e.g., "North", "South", "East", "West", "Central"
  store: string; // e.g., "Store #101", "Store #102", ...
  city: string; // e.g., "Chicago", "Dallas", "New York", ...
  storeFormat: string; // e.g., "Supercenter", "Express", "Flagship", "Neighborhood"
  category: string; // e.g., "Electronics", "Apparel", "Groceries", "Home & Living", "Health & Beauty"
  grossSales: number;
  discountAmount: number;
  netSales: number; // netSales = grossSales - discountAmount
  targetSales: number;
  transactionCount: number;
  returnAmount: number;
  stockLevel: number; // 0 to 100
  stockoutRiskLevel: "High" | "Medium" | "Low";
}

export interface RetailKPIs {
  netSales: number;
  targetSales: number;
  targetAchievement: number; // percentage (netSales / targetSales * 100)
  avgTransactionValue: number; // netSales / transactionCount
  returnRate: number; // returnAmount / netSales * 100
  discountRate: number; // discountAmount / grossSales * 100
  totalTransactions: number;
  totalDiscount: number;
  totalReturn: number;
  grossSales: number;
}

export interface RetailFilters {
  week: string[];
  region: string[];
  store: string[];
  city: string[];
  storeFormat: string[];
  category: string[];
}
