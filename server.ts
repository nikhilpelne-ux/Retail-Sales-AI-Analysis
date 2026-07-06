import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // API endpoint for generating AI insights based on retail metrics
  app.post("/api/gemini/insights", async (req: express.Request, res: express.Response) => {
    try {
      const { kpis, regionalPerformance, categoryPerformance, bottomStores, stockoutRisks } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(200).json({
          insights: "### ⚠️ Gemini API Key Missing\nTo unlock dynamic, real-time AI Business Insights, please configure your **GEMINI_API_KEY** in the **Secrets** panel (under Settings in the top-right).\n\nBelow is a static rule-based operational summary:\n- **Top Performing Region**: West region leads sales with high targets achievement.\n- **Apparel Return Concern**: Customer return rates for Apparel are elevated (~22%).\n- **Inventory Alert**: Stock levels in certain stores/categories are low. Check the stockout table."
        });
      }

      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const prompt = `
You are a retail sales intelligence expert and business BI consultant.
Analyze the following retail sales performance data for the current selection and provide a highly professional, action-oriented executive summary.

### CURRENT PERFORMANCE SUMMARY:
- Net Sales: $${kpis.netSales?.toLocaleString() ?? '0'}
- Sales Target: $${kpis.targetSales?.toLocaleString() ?? '0'}
- Target Achievement Rate: ${kpis.targetAchievement?.toFixed(1) ?? '0'}%
- Average Transaction Value (ATV): $${kpis.avgTransactionValue?.toFixed(2) ?? '0'}
- Customer Return Rate: ${kpis.returnRate?.toFixed(2) ?? '0'}% (Healthy baseline is < 8%)
- Discount Rate: ${kpis.discountRate?.toFixed(2) ?? '0'}% (Healthy baseline is 10-15%)

### REGION-BY-REGION PERFORMANCE:
${JSON.stringify(regionalPerformance, null, 2)}

### CATEGORY PERFORMANCE:
${JSON.stringify(categoryPerformance, null, 2)}

### TOP STORES MISSING TARGETS:
${JSON.stringify(bottomStores, null, 2)}

### STOCKOUT RISK EXPOSURE (Low Stock < 15):
${JSON.stringify(stockoutRisks, null, 2)}

Please write a highly polished, structured summary that includes:
1. **EXECUTIVE PERFORMANCE EVALUATION**: A brief summary (2-3 sentences) of overall sales velocity, target attainment, and overall health.
2. **REGIONAL & CATEGORY DRIVERS**: Identify the best and worst performing regions and categories. Address specific high-return categories (e.g. Apparel return issues) or high discount rates.
3. **CRITICAL ACTION PLAN FOR UNDERPERFORMERS**: Identify specific stores missing target significantly and outline direct, actionable interventions to address them.
4. **OPERATIONAL & STOCKOUT MITIGATION**: Summarize major stockout risks and propose concrete stocking/reorder recommendations.

Format your response using professional Markdown, use strong headers, clean spacing, and bullet points. Bold key metrics and store names. Keep it concise, high-impact, and strategic (under 350 words).
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      const text = response.text;
      res.json({ insights: text });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate AI insights" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
