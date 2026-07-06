import React, { useState, useRef } from "react";
import { Upload, FileSpreadsheet, RotateCcw, AlertCircle, CheckCircle, Download, FileText, Settings, Link2 } from "lucide-react";
import * as XLSX from "xlsx";
import { RetailRecord } from "../types";
import {
  parseCSV,
  getCSVTemplate,
  getSalesOnlyTemplate,
  getStoreMasterTemplate,
  parseStoreMaster,
  joinSalesAndStores,
  StoreMasterMapping
} from "../utils/csvHelper";

interface UploadZoneProps {
  onDataLoaded: (data: RetailRecord[]) => void;
  onResetToDefault: () => void;
  currentRecordCount: number;
  fileName?: string;
  setFileName: (name: string | undefined) => void;
}

type UploadMode = "unified" | "relational";

export default function UploadZone({
  onDataLoaded,
  onResetToDefault,
  currentRecordCount,
  fileName,
  setFileName
}: UploadZoneProps) {
  const [uploadMode, setUploadMode] = useState<UploadMode>("unified");

  // Single mode states
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Relational mode states
  const [salesUpload, setSalesUpload] = useState<{ name: string; records: RetailRecord[] } | null>(null);
  const [storesUpload, setStoresUpload] = useState<{ name: string; mappings: StoreMasterMapping[] } | null>(null);
  const [relationalError, setRelationalError] = useState<string | null>(null);
  const [relationalSuccess, setRelationalSuccess] = useState<boolean>(false);

  const salesInputRef = useRef<HTMLInputElement>(null);
  const storesInputRef = useRef<HTMLInputElement>(null);

  // Parse file to raw CSV text or directly extract sheets
  const getCSVTextFromFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const isExcel = file.name.endsWith(".xlsx") || file.name.endsWith(".xls");
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          if (isExcel) {
            const buffer = e.target?.result as ArrayBuffer;
            const data = new Uint8Array(buffer);
            const workbook = XLSX.read(data, { type: "array" });
            const firstSheetName = workbook.SheetNames[0];
            if (!firstSheetName) {
              return reject(new Error("No worksheets found inside the Excel file."));
            }
            const worksheet = workbook.Sheets[firstSheetName];
            const csvText = XLSX.utils.sheet_to_csv(worksheet);
            resolve(csvText);
          } else {
            resolve(e.target?.result as string);
          }
        } catch (err) {
          reject(err);
        }
      };

      reader.onerror = () => reject(new Error("File reading error."));

      if (isExcel) {
        reader.readAsArrayBuffer(file);
      } else {
        reader.readAsText(file);
      }
    });
  };

  // Process unified format
  const processFile = async (file: File) => {
    setError(null);
    setSuccess(false);

    const isExcel = file.name.endsWith(".xlsx") || file.name.endsWith(".xls");
    const isCsv = file.name.endsWith(".csv");
    const isJson = file.name.endsWith(".json");

    if (!isExcel && !isCsv && !isJson) {
      setError("Please upload a valid .csv, .json, .xlsx, or .xls file.");
      return;
    }

    try {
      let parsedRecords: RetailRecord[] = [];

      if (isJson) {
        const text = await new Promise<string>((res) => {
          const r = new FileReader();
          r.onload = (e) => res(e.target?.result as string);
          r.readAsText(file);
        });
        const raw = JSON.parse(text);
        parsedRecords = Array.isArray(raw) ? raw : [raw];
      } else {
        const csvText = await getCSVTextFromFile(file);
        parsedRecords = parseCSV(csvText);
      }

      if (parsedRecords.length === 0) {
        throw new Error("No valid retail records found in the uploaded file.");
      }

      onDataLoaded(parsedRecords);
      setFileName(file.name);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to parse file. Please verify its contents and formatting.");
    }
  };

  // Process Sales File in Relational Mode
  const processSalesFile = async (file: File) => {
    setRelationalError(null);
    try {
      const csvText = await getCSVTextFromFile(file);
      const parsedRecords = parseCSV(csvText);
      if (parsedRecords.length === 0) {
        throw new Error("No valid sales metrics rows found.");
      }
      setSalesUpload({ name: file.name, records: parsedRecords });
    } catch (err: any) {
      setRelationalError(`Sales Upload Fail: ${err.message || err}`);
    }
  };

  // Process Stores Directory in Relational Mode
  const processStoresFile = async (file: File) => {
    setRelationalError(null);
    try {
      const csvText = await getCSVTextFromFile(file);
      const mappings = parseStoreMaster(csvText);
      if (mappings.length === 0) {
        throw new Error("No valid Store mappings rows found.");
      }
      setStoresUpload({ name: file.name, mappings });
    } catch (err: any) {
      setRelationalError(`Stores Upload Fail: ${err.message || err}`);
    }
  };

  // Combine and Apply relational data
  const handleCompileRelational = () => {
    if (!salesUpload) {
      setRelationalError("Please upload at least the Sales Metrics data file.");
      return;
    }

    const storesData = storesUpload?.mappings || [];
    const joined = joinSalesAndStores(salesUpload.records, storesData);

    onDataLoaded(joined);
    setFileName(`Merged (${salesUpload.name} + ${storesUpload?.name || "Built-in Directory"})`);
    setRelationalSuccess(true);
    setTimeout(() => setRelationalSuccess(false), 3000);
  };

  // Unified drag drop events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Template download utility
  const downloadTextFile = (content: string, defaultName: string) => {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", defaultName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6" id="upload-zone-card">
      {/* Header section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800">Operational Data Ingestion</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {fileName ? (
                <span>Loaded custom data source: <strong className="text-indigo-600">{fileName}</strong> ({currentRecordCount} rows)</span>
              ) : (
                <span>Using built-in performance sample dataset ({currentRecordCount} records across 5 regions)</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* MODE B: RELATIONAL SALES + STORES MASTER JOIN */}
      <div className="flex flex-col gap-6">
        <div>
          <h3 className="text-sm font-semibold text-slate-700">Multi-Sheet Operational Compiler</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Upload your raw <strong>Sales Metrics file</strong> containing transactional figures (weekly sales, stocks) AND your <strong>Stores Directory master list</strong> mapping store names to their regional classification, physical city locations, and formats. We'll perform a client-side relational JOIN dynamically.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Slot 1: Sales Metrics */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 flex flex-col justify-between min-h-[160px]">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sheet 1: Sales Metrics</span>
                <button
                  onClick={() => downloadTextFile(getSalesOnlyTemplate(), "retail_sales_metrics_template.csv")}
                  className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Template
                </button>
              </div>
              <h4 className="text-sm font-bold text-slate-800 mt-2">Weekly Sales &amp; Target Metrics</h4>
              <p className="text-xs text-slate-500 mt-1">Contains Week, Store, Category, Gross Sales, Targets, Stock Level.</p>
            </div>

            <div className="mt-4">
              <input
                type="file"
                ref={salesInputRef}
                onChange={(e) => e.target.files?.[0] && processSalesFile(e.target.files[0])}
                accept=".csv,.xlsx,.xls"
                className="hidden"
              />
              {salesUpload ? (
                <div className="flex items-center justify-between bg-emerald-50 border border-emerald-100 rounded-lg p-2">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-medium truncate">
                    <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span className="truncate">{salesUpload.name}</span>
                  </div>
                  <button
                    onClick={() => setSalesUpload(null)}
                    className="text-[10px] text-rose-600 hover:underline font-bold ml-2 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => salesInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-white hover:bg-indigo-50/20 rounded-xl py-3 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Upload Sales Data
                </button>
              )}
            </div>
          </div>

          {/* Slot 2: Store Master Directory */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 flex flex-col justify-between min-h-[160px]">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sheet 2: Stores Directory</span>
                <button
                  onClick={() => downloadTextFile(getStoreMasterTemplate(), "retail_stores_directory_template.csv")}
                  className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Template
                </button>
              </div>
              <h4 className="text-sm font-bold text-slate-800 mt-2">Stores Regional Directory Map</h4>
              <p className="text-xs text-slate-500 mt-1">Maps Store Name directly to Region, City, and physical Store Format.</p>
            </div>

            <div className="mt-4">
              <input
                type="file"
                ref={storesInputRef}
                onChange={(e) => e.target.files?.[0] && processStoresFile(e.target.files[0])}
                accept=".csv,.xlsx,.xls"
                className="hidden"
              />
              {storesUpload ? (
                <div className="flex items-center justify-between bg-emerald-50 border border-emerald-100 rounded-lg p-2">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-medium truncate">
                    <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span className="truncate">{storesUpload.name}</span>
                  </div>
                  <button
                    onClick={() => setStoresUpload(null)}
                    className="text-[10px] text-rose-600 hover:underline font-bold ml-2 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => storesInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-white hover:bg-indigo-50/20 rounded-xl py-3 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Upload Stores Directory
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 pt-4 mt-2 gap-4">
          <div className="flex items-center gap-2.5">
            {relationalError && (
              <div className="flex items-center gap-1.5 text-xs text-rose-600 font-semibold bg-rose-50 border border-rose-100 rounded-lg px-3 py-1.5">
                <AlertCircle className="w-4 h-4" />
                <span>{relationalError}</span>
              </div>
            )}
            {relationalSuccess && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-1.5">
                <CheckCircle className="w-4 h-4" />
                <span>Successfully compiled and linked dataset!</span>
              </div>
            )}
            {!relationalError && !relationalSuccess && (
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Link2 className="w-3.5 h-3.5" />
                {salesUpload && storesUpload
                  ? "Both files ready to compile."
                  : salesUpload
                  ? "Ready. If no store master list is loaded, we map remaining fields with default fallbacks."
                  : "Upload raw metrics file to begin compilation."}
              </span>
            )}
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            {fileName && (
              <button
                onClick={() => {
                  onResetToDefault();
                  setFileName(undefined);
                  setError(null);
                  setSalesUpload(null);
                  setStoresUpload(null);
                  setRelationalError(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Reset Default
              </button>
            )}
            <button
              onClick={handleCompileRelational}
              disabled={!salesUpload}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shadow-md shadow-indigo-600/10"
            >
              <Link2 className="w-4 h-4" />
              Compile &amp; Apply Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
