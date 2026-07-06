import { RetailRecord } from "../types";

// Helper to clean and normalize headers
function normalizeHeader(h: string): string {
  return h.toLowerCase().trim().replace(/[\s_-]+/g, "");
}

export interface StoreMasterMapping {
  store: string;
  region: string;
  city: string;
  storeFormat: string;
}

// Simple, robust Store Master parser
export function parseStoreMaster(text: string): StoreMasterMapping[] {
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
  if (lines.length < 2) return [];

  // Detect delimiter
  let delimiter = ",";
  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  if (semicolonCount > commaCount && semicolonCount > tabCount) {
    delimiter = ";";
  } else if (tabCount > commaCount && tabCount > semicolonCount) {
    delimiter = "\t";
  }

  const headers = parseCSVRow(lines[0], delimiter).map(h => normalizeHeader(h));
  const mappings: StoreMasterMapping[] = [];

  const fieldMapping: { [key: string]: number } = {};
  const targetFields = {
    store: ["store", "storename", "outlet", "outletname", "branch"],
    region: ["region", "reg", "zone", "territory", "district"],
    city: ["city", "location", "town", "state"],
    storeFormat: ["storeformat", "format", "type", "outlettype", "classification", "storetype"]
  };

  headers.forEach((header, index) => {
    for (const [field, aliases] of Object.entries(targetFields)) {
      // 1. Exact match with any alias
      const isExact = aliases.some(alias => alias === header);
      if (isExact) {
        fieldMapping[field] = index;
        continue;
      }

      // 2. Fallback Substring matches for longer field names
      const isSubMatch = aliases.some(alias => {
        if (alias.length >= 3 && header.includes(alias)) return true;
        if (header.length >= 3 && alias.includes(header)) return true;
        return false;
      });

      if (isSubMatch && fieldMapping[field] === undefined) {
        fieldMapping[field] = index;
      }
    }
  });

  for (let i = 1; i < lines.length; i++) {
    const row = parseCSVRow(lines[i], delimiter);
    if (row.length === 0) continue;

    const getString = (field: string, fallback: string = ""): string => {
      const idx = fieldMapping[field];
      if (idx === undefined || !row[idx]) return fallback;
      return row[idx].trim();
    };

    const store = getString("store");
    if (!store) continue;

    mappings.push({
      store,
      region: getString("region", "National"),
      city: getString("city", "Unknown City"),
      storeFormat: getString("storeFormat", "Standard")
    });
  }

  return mappings;
}

export function getStoreMasterTemplate(): string {
  return `Store,Region,City,Store Format
Eastern Hub (New York),East,New York,Supercenter
Southern Hub (Atlanta),South,Atlanta,Flagship
Western Hub (Seattle),West,Seattle,Flagship
Central Hub (Denver),Central,Denver,Neighborhood
`;
}

// Simple, robust CSV parser
export function parseCSV(text: string): RetailRecord[] {
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
  if (lines.length < 2) return [];

  // Detect delimiter
  let delimiter = ",";
  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  if (semicolonCount > commaCount && semicolonCount > tabCount) {
    delimiter = ";";
  } else if (tabCount > commaCount && tabCount > semicolonCount) {
    delimiter = "\t";
  }

  const headers = parseCSVRow(lines[0], delimiter).map(h => normalizeHeader(h));
  const records: RetailRecord[] = [];

  // Map header index to expected fields
  const fieldMapping: { [key: string]: number } = {};
  const targetFields = {
    week: ["week", "wk", "period", "date", "timeline"],
    region: ["region", "reg", "zone", "territory", "district"],
    store: ["store", "storename", "outlet", "outletname", "branch"],
    city: ["city", "location", "town", "state"],
    storeFormat: ["storeformat", "format", "type", "outlettype", "classification", "storetype"],
    category: ["category", "prodcat", "productcategory", "department", "dept", "item"],
    grossSales: ["grosssales", "gross", "grossamount", "grossrevenue", "salesgross", "sales"],
    discountAmount: ["discountamount", "discount", "discounts", "discountamt", "markdown"],
    netSales: ["netsales", "net", "netamount", "netrevenue", "salesnet", "revenue"],
    targetSales: ["targetsales", "target", "targets", "salesgoal", "quota", "budget"],
    transactionCount: ["transactioncount", "transactions", "txcount", "orders", "salescount", "volume"],
    returnAmount: ["returnamount", "returns", "return", "refunds", "refundamount"],
    stockLevel: ["stocklevel", "stock", "stockpct", "inventory", "onhand", "availability"]
  };

  headers.forEach((header, index) => {
    for (const [field, aliases] of Object.entries(targetFields)) {
      // 1. Exact match with any alias
      const isExact = aliases.some(alias => alias === header);
      if (isExact) {
        fieldMapping[field] = index;
        continue;
      }

      // 2. Substring matching for robust mapping of custom complex header names (e.g. Net Sales ($), Gross (USD))
      const isSubMatch = aliases.some(alias => {
        if (alias.length >= 3 && header.includes(alias)) return true;
        if (header.length >= 3 && alias.includes(header)) return true;
        return false;
      });

      if (isSubMatch && fieldMapping[field] === undefined) {
        fieldMapping[field] = index;
      }
    }
  });

  // Fallback map if exact matches fail
  const requiredKeys = Object.keys(targetFields);

  const parseNumber = (rawStr: string): number => {
    let clean = rawStr.trim();
    if (!clean) return 0;
    // Check for negative represented in parenthesis, e.g. (1,234.50)
    const isNegativeParenthesis = clean.startsWith("(") && clean.endsWith(")");
    clean = clean.replace(/[^\d.-]/g, "");
    let val = parseFloat(clean);
    if (isNaN(val)) return 0;
    if (isNegativeParenthesis) val = -val;
    return val;
  };

  for (let i = 1; i < lines.length; i++) {
    const row = parseCSVRow(lines[i], delimiter);
    if (row.length < 2) continue; // skip completely empty lines

    const getNum = (field: string, fallback: number = 0): number => {
      const idx = fieldMapping[field];
      if (idx === undefined || !row[idx]) return fallback;
      return parseNumber(row[idx]);
    };

    const getString = (field: string, fallback: string = ""): string => {
      const idx = fieldMapping[field];
      if (idx === undefined || !row[idx]) return fallback;
      return row[idx].trim();
    };

    const grossSales = getNum("grossSales");
    const discountAmount = getNum("discountAmount");
    const netSales = fieldMapping["netSales"] !== undefined ? getNum("netSales") : (grossSales - discountAmount);
    const stockLevel = Math.max(0, Math.min(100, getNum("stockLevel", 50)));

    let stockoutRiskLevel: "High" | "Medium" | "Low" = "Low";
    if (stockLevel < 15) stockoutRiskLevel = "High";
    else if (stockLevel < 40) stockoutRiskLevel = "Medium";

    records.push({
      id: `uploaded-${i}`,
      week: getString("week", "Week 1"),
      region: getString("region", "National"),
      store: getString("store", "Store Unknown"),
      city: getString("city", "Unknown City"),
      storeFormat: getString("storeFormat", "Standard"),
      category: getString("category", "General"),
      grossSales,
      discountAmount,
      netSales,
      targetSales: getNum("targetSales", netSales * 1.05), // fallback slightly higher
      transactionCount: getNum("transactionCount", Math.round(netSales / 100)),
      returnAmount: getNum("returnAmount", 0),
      stockLevel,
      stockoutRiskLevel
    });
  }

  return records;
}

// Handles simple comma/delimiter separation, ignoring delimiters inside double quotes
function parseCSVRow(rowText: string, delimiter: string = ","): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < rowText.length; i++) {
    const char = rowText[i];
    if (char === '"') {
      if (inQuotes && rowText[i + 1] === '"') {
        current += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

// Convert JSON array of records back to CSV for download
export function convertToCSV(records: RetailRecord[]): string {
  const headers = [
    "Week", "Region", "Store", "City", "Store Format", "Category",
    "Gross Sales", "Discount Amount", "Net Sales", "Target Sales",
    "Transaction Count", "Return Amount", "Stock Level", "Stockout Risk"
  ];

  const rows = records.map(r => [
    r.week,
    `"${r.region}"`,
    `"${r.store}"`,
    `"${r.city}"`,
    `"${r.storeFormat}"`,
    `"${r.category}"`,
    r.grossSales,
    r.discountAmount,
    r.netSales,
    r.targetSales,
    r.transactionCount,
    r.returnAmount,
    r.stockLevel,
    r.stockoutRiskLevel
  ]);

  return [headers.join(","), ...rows.map(row => row.join(","))].join("\n");
}

// Generate an example template CSV content
export function getCSVTemplate(): string {
  return `Week,Region,Store,City,Store Format,Category,Gross Sales,Discount Amount,Net Sales,Target Sales,Transaction Count,Return Amount,Stock Level
Week 1,East,Eastern Hub (New York),New York,Supercenter,Electronics,125000,10000,115000,110000,250,5500,45
Week 1,East,Eastern Hub (New York),New York,Supercenter,Apparel,45000,9000,36000,40000,240,7920,35
Week 1,South,Southern Hub (Atlanta),Atlanta,Flagship,Electronics,85000,15000,70000,90000,155,4200,60
Week 1,South,Southern Hub (Atlanta),Atlanta,Flagship,Apparel,38000,6840,31160,40000,210,6850,22
Week 1,West,Western Hub (Seattle),Seattle,Flagship,Electronics,140000,11200,128800,120000,285,6400,12
Week 1,West,Western Hub (Seattle),Seattle,Flagship,Groceries,32000,1600,30400,30000,405,600,85
Week 1,Central,Central Hub (Denver),Denver,Neighborhood,Groceries,48000,2400,45600,44000,600,910,14
Week 1,Central,Central Hub (Denver),Denver,Neighborhood,Electronics,55000,4400,50600,48000,110,2500,75
`;
}

export function getSalesOnlyTemplate(): string {
  return `Week,Store,Category,Gross Sales,Discount Amount,Target Sales,Transaction Count,Stock Level
Week 1,Eastern Hub (New York),Electronics,125000,10000,110000,250,45
Week 1,Eastern Hub (New York),Apparel,45000,9000,40000,240,35
Week 1,Southern Hub (Atlanta),Electronics,85000,15000,90000,155,60
Week 1,Southern Hub (Atlanta),Apparel,38000,6840,40000,210,22
Week 1,Western Hub (Seattle),Electronics,140000,11200,120000,285,12
Week 1,Western Hub (Seattle),Groceries,32000,1600,30000,405,85
`;
}

export function joinSalesAndStores(
  salesRecords: RetailRecord[],
  storeMappings: StoreMasterMapping[]
): RetailRecord[] {
  if (storeMappings.length === 0) return salesRecords;

  const storeMap = new Map<string, StoreMasterMapping>();
  storeMappings.forEach((m) => {
    storeMap.set(m.store.toLowerCase().trim(), m);
  });

  return salesRecords.map((r) => {
    const storeKey = r.store.toLowerCase().trim();
    const mapping = storeMap.get(storeKey);
    if (mapping) {
      return {
        ...r,
        region: mapping.region,
        city: mapping.city,
        storeFormat: mapping.storeFormat
      };
    }
    return r;
  });
}
