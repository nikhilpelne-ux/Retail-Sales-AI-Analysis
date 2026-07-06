import { RetailRecord } from "./types";

const REGIONS_DATA = [
  { name: "North", cities: ["Chicago", "Boston"], formats: ["Supercenter", "Express"] },
  { name: "South", cities: ["Atlanta", "Dallas"], formats: ["Flagship", "Neighborhood"] },
  { name: "East", cities: ["New York", "Philadelphia"], formats: ["Supercenter", "Flagship"] },
  { name: "West", cities: ["Seattle", "San Jose"], formats: ["Flagship", "Express"] },
  { name: "Central", cities: ["Denver", "St. Louis"], formats: ["Neighborhood", "Express"] }
];

const CATEGORIES = [
  "Electronics",
  "Apparel",
  "Groceries",
  "Home & Living",
  "Health & Beauty"
];

const WEEKS = ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"];

// Generate deterministic realistic retail data
export function generateDefaultData(): RetailRecord[] {
  const records: RetailRecord[] = [];
  let idCounter = 1;

  WEEKS.forEach((week) => {
    REGIONS_DATA.forEach((regionObj) => {
      regionObj.cities.forEach((city, cityIndex) => {
        const storeName = `${regionObj.name}ern Hub (${city})`;
        const format = regionObj.formats[cityIndex % regionObj.formats.length];

        CATEGORIES.forEach((category) => {
          // Add some variance based on region and category
          let baseSales = 25000;
          let targetMultiplier = 1.0;
          let returnChance = 0.05; // 5% base return rate
          let discountChance = 0.12; // 12% base discount rate

          // Region-specific characteristics for interesting business insights
          if (regionObj.name === "South") {
            // South is underperforming relative to high targets
            baseSales = 18000;
            targetMultiplier = 1.3; // High target, hard to meet
            discountChance = 0.18; // Heavy discounting to drive volume
          } else if (regionObj.name === "West") {
            // West is high performing
            baseSales = 38000;
            targetMultiplier = 0.9; // Modest targets, easily beaten
          }

          // Category-specific characteristics
          if (category === "Apparel") {
            returnChance = 0.22; // Apparel has notoriously high returns (22%)
            baseSales += 5000;
          } else if (category === "Electronics") {
            baseSales += 15000; // Higher ticket size
            discountChance = 0.08; // Lower discount rate
          } else if (category === "Groceries") {
            baseSales += 8000;
            returnChance = 0.02; // Very low return rate
            discountChance = 0.05;
          }

          // Add random-like deterministic variance based on counters
          const seedValue = (idCounter * 17) % 100;
          const variance = 0.8 + (seedValue / 250); // -20% to +20% variance

          const grossSales = Math.round(baseSales * variance);
          const discountAmount = Math.round(grossSales * (discountChance + (seedValue % 5) / 100));
          const netSales = grossSales - discountAmount;
          const targetSales = Math.round(baseSales * targetMultiplier * (1.0 + ((seedValue % 7) - 3) / 100));

          // Calculate average transaction size depending on category
          let avgTicket = 150;
          if (category === "Electronics") avgTicket = 450;
          if (category === "Groceries") avgTicket = 75;
          if (category === "Health & Beauty") avgTicket = 90;

          const transactionCount = Math.round(netSales / avgTicket);
          const returnAmount = Math.round(netSales * (returnChance + (seedValue % 6) / 100));

          // Stock level (simulate inventory status)
          // Some items have high risk in certain locations
          let stockLevel = Math.round(20 + (seedValue % 80));
          if (category === "Electronics" && regionObj.name === "East" && week === "Week 4") {
            stockLevel = 8; // stockout risk high
          } else if (category === "Groceries" && regionObj.name === "Central") {
            stockLevel = 12; // stockout risk high
          }

          let stockoutRiskLevel: "High" | "Medium" | "Low" = "Low";
          if (stockLevel < 15) {
            stockoutRiskLevel = "High";
          } else if (stockLevel < 40) {
            stockoutRiskLevel = "Medium";
          }

          records.push({
            id: `rec-${idCounter++}`,
            week,
            region: regionObj.name,
            store: storeName,
            city,
            storeFormat: format,
            category,
            grossSales,
            discountAmount,
            netSales,
            targetSales,
            transactionCount,
            returnAmount,
            stockLevel,
            stockoutRiskLevel,
          });
        });
      });
    });
  });

  return records;
}

export const defaultRetailData = generateDefaultData();
