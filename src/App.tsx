import { useState, useMemo } from "react";
import { Download, FileSpreadsheet, Sparkles, FilterX } from "lucide-react";
import { defaultRetailData } from "./defaultData";
import { RetailFilters, RetailRecord } from "./types";
import { convertToCSV } from "./utils/csvHelper";
import UploadZone from "./components/UploadZone";
import FilterPanel from "./components/FilterPanel";
import KPICardsGrid from "./components/KPICardsGrid";
import AnalyticsCharts from "./components/AnalyticsCharts";
import InsightsPanel from "./components/InsightsPanel";

export default function App() {
  const [records, setRecords] = useState<RetailRecord[]>(defaultRetailData);
  const [fileName, setFileName] = useState<string | undefined>(undefined);

  // Filter states
  const [filters, setFilters] = useState<RetailFilters>({
    week: [],
    region: [],
    store: [],
    city: [],
    storeFormat: [],
    category: []
  });

  // Reset to default sample generator
  const handleResetToDefault = () => {
    setRecords(defaultRetailData);
    setFilters({
      week: [],
      region: [],
      store: [],
      city: [],
      storeFormat: [],
      category: []
    });
  };

  // Filter application logic
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filters.week.length > 0 && !filters.week.includes(r.week)) return false;
      if (filters.region.length > 0 && !filters.region.includes(r.region)) return false;
      if (filters.store.length > 0 && !filters.store.includes(r.store)) return false;
      if (filters.city.length > 0 && !filters.city.includes(r.city)) return false;
      if (filters.storeFormat.length > 0 && !filters.storeFormat.includes(r.storeFormat)) return false;
      if (filters.category.length > 0 && !filters.category.includes(r.category)) return false;
      return true;
    });
  }, [records, filters]);

  // Export current active filter slice as CSV file
  const handleExportFilteredData = () => {
    const csvContent = convertToCSV(filteredRecords);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const dateStr = new Date().toISOString().split("T")[0];
    link.setAttribute("download", `retail_sales_export_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Check if any filter is active
  const isFilterActive = Object.values(filters).some((arr) => (arr as string[]).length > 0);

  const handleClearFilters = () => {
    setFilters({
      week: [],
      region: [],
      store: [],
      city: [],
      storeFormat: [],
      category: []
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col pb-12" id="app-container">
      {/* Premium Elegant Header */}
      <header className="bg-white border-b border-slate-200 py-4 px-4 sm:px-8 shadow-sm" id="app-header">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-indigo-600/20 flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-indigo-600 font-semibold text-[10px] tracking-wider uppercase">
                <Sparkles className="w-3 h-3 text-indigo-500" />
                <span>AI-Powered Operational Analytics</span>
              </div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                RetaiLyze <span className="text-slate-400 font-normal">Intelligence</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportFilteredData}
              disabled={filteredRecords.length === 0}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-xs font-semibold px-4.5 py-2.5 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shadow-md shadow-indigo-600/10"
              id="btn-export-csv"
            >
              <Download className="w-3.5 h-3.5" />
              Export Report
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Dashboard */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-8 mt-6 flex-1 flex flex-col gap-6" id="dashboard-main">
        {/* Upload & Source Zone */}
        <section aria-label="Data Source Upload">
          <UploadZone
            onDataLoaded={setRecords}
            onResetToDefault={handleResetToDefault}
            currentRecordCount={records.length}
            fileName={fileName}
            setFileName={setFileName}
          />
        </section>

        {/* Dynamic Interactive Filters */}
        <section aria-label="Filters Panel">
          <FilterPanel
            records={records}
            filters={filters}
            onFilterChange={setFilters}
          />
        </section>

        {/* KPI Performance Section */}
        <section aria-label="KPI Metrics Summary" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-700 tracking-wide uppercase">
                Core Sales KPIs
              </h2>
              <span className="text-slate-300">|</span>
              <span className="text-xs text-slate-500 font-medium font-mono">
                Showing {filteredRecords.length} of {records.length} records matching selection
              </span>
            </div>

            {isFilterActive && (
              <button
                onClick={handleClearFilters}
                className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium transition-colors cursor-pointer"
              >
                <FilterX className="w-3.5 h-3.5" />
                Reset Selection
              </button>
            )}
          </div>

          <KPICardsGrid filteredRecords={filteredRecords} />
        </section>

        {/* Dashboard Analytics & AI Insights Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6" id="analytics-grid-container">
          {/* Main Visual Charts - 2/3 width on wide screens */}
          <div className="xl:col-span-2 flex flex-col gap-6" id="charts-container">
            <section aria-label="Performance Visualizations">
              <AnalyticsCharts filteredRecords={filteredRecords} />
            </section>
          </div>

          {/* AI Advisor Panel - 1/3 width on wide screens */}
          <div className="flex flex-col h-full" id="insights-container">
            <section aria-label="AI Advice Summary" className="sticky top-6">
              <InsightsPanel filteredRecords={filteredRecords} allRecords={records} />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
