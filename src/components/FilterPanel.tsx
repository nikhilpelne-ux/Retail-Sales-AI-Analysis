import React from "react";
import { Filter, X, CheckSquare, Square } from "lucide-react";
import { RetailFilters, RetailRecord } from "../types";

interface FilterPanelProps {
  records: RetailRecord[];
  filters: RetailFilters;
  onFilterChange: (updatedFilters: RetailFilters) => void;
}

export default function FilterPanel({
  records,
  filters,
  onFilterChange
}: FilterPanelProps) {
  // Extract distinct values dynamically from records
  const distinctValues = React.useMemo(() => {
    const keys: (keyof RetailFilters)[] = [
      "week",
      "region",
      "store",
      "city",
      "storeFormat",
      "category"
    ];

    const result: { [key in keyof RetailFilters]: string[] } = {
      week: [],
      region: [],
      store: [],
      city: [],
      storeFormat: [],
      category: []
    };

    keys.forEach((key) => {
      // map property correctly
      const prop = key === "storeFormat" ? "storeFormat" : key;
      const set = new Set(records.map(r => r[prop as keyof RetailRecord] as string));
      result[key] = Array.from(set).filter(Boolean).sort();
    });

    return result;
  }, [records]);

  // Handle toggling of individual items
  const handleToggleValue = (field: keyof RetailFilters, value: string) => {
    const currentList = filters[field];
    let updated: string[];

    if (currentList.includes(value)) {
      updated = currentList.filter(v => v !== value);
    } else {
      updated = [...currentList, value];
    }

    onFilterChange({
      ...filters,
      [field]: updated
    });
  };

  const handleSelectAll = (field: keyof RetailFilters) => {
    onFilterChange({
      ...filters,
      [field]: [] // empty list represents "All Selected"
    });
  };

  const handleClearAll = () => {
    onFilterChange({
      week: [],
      region: [],
      store: [],
      city: [],
      storeFormat: [],
      category: []
    });
  };

  // Count active filter constraints
  const activeFiltersCount = Object.values(filters).reduce((acc, curr) => acc + (curr.length > 0 ? 1 : 0), 0);

  const filterFields: { label: string; key: keyof RetailFilters }[] = [
    { label: "Weeks", key: "week" },
    { label: "Regions", key: "region" },
    { label: "Cities", key: "city" },
    { label: "Store Formats", key: "storeFormat" },
    { label: "Store Outlets", key: "store" },
    { label: "Categories", key: "category" }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5" id="filter-panel">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-800">Operational Filters</h2>
          {activeFiltersCount > 0 && (
            <span className="bg-indigo-50 text-indigo-700 text-xs px-2.5 py-0.5 rounded-full font-medium">
              {activeFiltersCount} Active
            </span>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <button
            onClick={handleClearAll}
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 font-medium transition-colors cursor-pointer"
            id="clear-filters-btn"
          >
            <X className="w-3.5 h-3.5" />
            Clear Filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {filterFields.map(({ label, key }) => {
          const selectedList = filters[key];
          const available = distinctValues[key];
          const isAll = selectedList.length === 0;

          return (
            <div key={key} className="flex flex-col" id={`filter-${key}`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
                  {label}
                </span>
                {!isAll && (
                  <button
                    onClick={() => handleSelectAll(key)}
                    className="text-[10px] text-indigo-600 hover:text-indigo-800 font-medium cursor-pointer"
                  >
                    Select All
                  </button>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50 max-h-36 overflow-y-auto">
                <div className="p-1.5 space-y-0.5">
                  {/* "All" Option */}
                  <button
                    onClick={() => handleSelectAll(key)}
                    className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                      isAll
                        ? "bg-indigo-50 text-indigo-700 font-semibold"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>All {label}</span>
                    {isAll && <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />}
                  </button>

                  {/* List of values */}
                  {available.map((val) => {
                    const isSelected = selectedList.includes(val);
                    return (
                      <button
                        key={val}
                        onClick={() => handleToggleValue(key, val)}
                        className={`w-full text-left px-2 py-1.5 rounded-lg text-xs flex items-center gap-2 transition-colors ${
                          isSelected
                            ? "bg-white text-slate-800 shadow-sm border border-slate-100 font-medium"
                            : "text-slate-600 hover:bg-slate-100 border border-transparent"
                        }`}
                      >
                        <span className="flex-1 truncate">{val}</span>
                        {isSelected ? (
                          <CheckSquare className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
