'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ArrowUpRight, ArrowDownRight, Search, X, Loader2, Building, ChevronRight } from 'lucide-react';
import { SectorScreeningSummary, StockMasterItem } from '@/lib/institutional/types';

interface TopMarketFlowHeaderProps {
  leadingSector?: SectorScreeningSummary | null;
  laggingSector?: SectorScreeningSummary | null;
  bullishCount: number;
  bearishCount: number;
  totalScanned: number;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedExchange: 'ALL' | 'NSE' | 'BSE';
  onExchangeChange: (ex: 'ALL' | 'NSE' | 'BSE') => void;
  onSelectStock?: (stock: StockMasterItem) => void;
  onOpenSearchModal?: () => void;
}

export function TopMarketFlowHeader({
  leadingSector,
  laggingSector,
  bullishCount,
  bearishCount,
  totalScanned,
  searchQuery,
  onSearchChange,
  selectedExchange,
  onExchangeChange,
  onSelectStock,
}: TopMarketFlowHeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<StockMasterItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Debounced live search across all 5,720+ stocks master
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setDropdownOpen(false);
      return;
    }

    let active = true;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const qParams = new URLSearchParams();
        qParams.set('query', searchQuery.trim());
        if (selectedExchange !== 'ALL') qParams.set('exchange', selectedExchange);

        const res = await fetch(`/api/institutional/scanner?${qParams.toString()}`);
        const data = await res.json();
        if (active && data.success && Array.isArray(data.searchedStocks)) {
          setSearchResults(data.searchedStocks.slice(0, 10));
          setDropdownOpen(data.searchedStocks.length > 0);
          setHighlightedIndex(0);
        }
      } catch (err) {
        console.error('Search fetch error:', err);
      } finally {
        if (active) setIsSearching(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedExchange]);

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (stock: StockMasterItem) => {
    setDropdownOpen(false);
    onSearchChange('');
    if (onSelectStock) {
      onSelectStock(stock);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen || searchResults.length === 0) {
      if (e.key === 'Enter' && searchQuery.trim()) {
        // Try fallback selection if exact symbol
        const sym = searchQuery.trim().toUpperCase();
        onSelectStock?.({
          id: sym,
          symbol: sym,
          companyName: sym,
          exchange: selectedExchange === 'BSE' ? 'BSE' : 'NSE',
          isin: '',
          sector: 'Equities',
          industry: 'Diversified',
          marketCapCategory: 'MID',
          instrumentKeyNSE: `NSE_EQ|${sym}`,
        });
        setDropdownOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (searchResults[highlightedIndex]) {
        handleSelect(searchResults[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    }
  };
  // Generate sample distribution dots for the visual timeline meter
  const meterDots = [
    { pos: 10, val: -3.8, active: false },
    { pos: 18, val: -2.5, active: true },
    { pos: 25, val: -1.8, active: true },
    { pos: 35, val: -0.9, active: true },
    { pos: 42, val: -0.3, active: false },
    { pos: 48, val: -0.1, active: true },
    { pos: 50, val: 0.0, center: true },
    { pos: 53, val: 0.2, active: true },
    { pos: 60, val: 0.8, active: true },
    { pos: 68, val: 1.4, active: true },
    { pos: 76, val: 2.2, active: true },
    { pos: 85, val: 3.1, active: true },
    { pos: 92, val: 3.9, active: false },
  ];

  const leadName = leadingSector?.sectorName || 'REALTY';
  const leadPct = leadingSector ? `+${leadingSector.sectorTrendPct.toFixed(2)}%` : '+1.12%';
  const lagName = laggingSector?.sectorName || 'PHARMA';
  const lagPct = laggingSector ? `${laggingSector.sectorTrendPct.toFixed(2)}%` : '-0.68%';

  return (
    <div className="w-full bg-[#04070e] border-b border-slate-800/90 px-3 sm:px-6 py-2.5 flex flex-col xl:flex-row items-center justify-between gap-3 text-xs font-mono select-none">
      {/* Left: Lagging & Leading Sector Pills */}
      <div className="flex flex-wrap items-center gap-4 sm:gap-6 shrink-0 w-full xl:w-auto justify-between xl:justify-start">
        {/* Lagging Sector */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-sans font-semibold tracking-wider text-slate-400 uppercase">
            LAGGING SECTOR
          </span>
          <div className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/40 border border-rose-500/30 text-rose-400 font-bold shadow-[0_0_12px_rgba(244,63,94,0.15)]">
            <span>{lagName.toUpperCase()}</span>
            <span>{lagPct}</span>
            <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
          </div>
        </div>

        {/* Center Meter: Glowing Particle Distribution Bar */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-slate-950/80 rounded-full border border-slate-800/80 w-64 lg:w-80 relative overflow-hidden">
          <span className="text-[9px] text-rose-400 font-bold shrink-0">-4%</span>
          <div className="relative flex-1 h-3 flex items-center">
            {/* Center Axis */}
            <div className="absolute inset-x-0 h-[1px] bg-gradient-to-r from-rose-500/40 via-slate-600 to-emerald-500/40" />
            <div className="absolute left-1/2 -top-1 bottom-0 w-[1px] bg-slate-400 z-10" />
            
            {/* Dots */}
            {meterDots.map((dot, idx) => (
              <span
                key={idx}
                style={{ left: `${dot.pos}%` }}
                className={`absolute w-1.5 h-1.5 rounded-full -translate-x-1/2 ${
                  dot.center
                    ? 'w-2 h-2 bg-white shadow-[0_0_8px_#ffffff]'
                    : dot.val > 0
                    ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]'
                    : 'bg-rose-400 shadow-[0_0_6px_#f43f5e]'
                } ${dot.active ? 'opacity-90' : 'opacity-30'}`}
              />
            ))}
          </div>
          <span className="text-[9px] text-emerald-400 font-bold shrink-0">+4%</span>
        </div>

        {/* Leading Sector */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-sans font-semibold tracking-wider text-slate-400 uppercase">
            LEADING SECTOR
          </span>
          <div className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 font-bold shadow-[0_0_12px_rgba(16,185,129,0.15)]">
            <span>{leadName.toUpperCase()}</span>
            <span>{leadPct}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
          </div>
        </div>
      </div>

      {/* Center/Right: Stock Search & Exchange Switcher */}
      <div className="flex items-center gap-2 w-full xl:w-auto justify-between xl:justify-end">
        {/* Broker-Grade Autocomplete Search Input */}
        <div ref={searchBoxRef} className="relative flex-1 sm:w-72 xl:w-80">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                if (searchQuery.trim() && searchResults.length > 0) setDropdownOpen(true);
              }}
              placeholder="Search 5,700+ NSE/BSE stocks (e.g. TATAMOTORS, SBI, DMART)..."
              className="w-full bg-[#0a0f1c] border border-slate-800 text-slate-200 text-xs rounded-lg pl-9 pr-8 py-1.5 focus:outline-none focus:border-cyan-500 font-sans transition-all placeholder:text-slate-500 shadow-inner"
            />
            {isSearching ? (
              <Loader2 className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-cyan-400 animate-spin" />
            ) : searchQuery.trim() ? (
              <button
                onClick={() => {
                  onSearchChange('');
                  setDropdownOpen(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          {/* Autocomplete Dropdown matching Zerodha / Groww / Dhan */}
          {dropdownOpen && searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1.5 bg-[#070b14] border border-slate-700/80 rounded-xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-800/80 animate-in fade-in duration-150 backdrop-blur-md">
              <div className="px-3 py-1.5 bg-slate-900/90 flex items-center justify-between text-[10px] text-slate-400 font-sans border-b border-slate-800">
                <span className="font-semibold text-slate-300">NSE & BSE LISTED EQUITIES</span>
                <span className="font-mono text-cyan-400">↑↓ to navigate, Enter to open</span>
              </div>
              <div className="max-h-72 overflow-y-auto custom-scrollbar">
                {searchResults.map((stk, idx) => (
                  <div
                    key={`${stk.exchange}-${stk.symbol}-${idx}`}
                    onClick={() => handleSelect(stk)}
                    className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      idx === highlightedIndex
                        ? 'bg-cyan-950/70 border-l-2 border-cyan-400 text-white'
                        : 'hover:bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <span className="font-mono font-bold text-xs text-white">
                        {stk.symbol}
                      </span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                          stk.exchange === 'NSE'
                            ? 'bg-blue-950 text-blue-300 border-blue-700/60'
                            : stk.exchange === 'BSE'
                            ? 'bg-amber-950 text-amber-300 border-amber-700/60'
                            : 'bg-indigo-950 text-indigo-300 border-indigo-700/60'
                        }`}
                      >
                        {stk.exchange}
                      </span>
                      <span className="text-[11px] text-slate-400 truncate max-w-[150px] sm:max-w-[180px]">
                        {stk.companyName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
                        {stk.sector}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Exchange Filter */}
        <div className="flex items-center bg-[#0a0f1c] border border-slate-800 rounded-lg p-0.5">
          {(['ALL', 'NSE', 'BSE'] as const).map((ex) => (
            <button
              key={ex}
              onClick={() => onExchangeChange(ex)}
              className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                selectedExchange === ex
                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {ex}
            </button>
          ))}
        </div>

        {/* Bullish / Bearish Market Totals */}
        <div className="flex items-center gap-3 pl-3 border-l border-slate-800 shrink-0">
          <div className="flex items-center gap-1 text-emerald-400 font-extrabold text-sm">
            <span className="text-[10px] text-emerald-500/80">▲ BULLISH</span>
            <span className="text-base tracking-tight">{bullishCount}</span>
          </div>
          <div className="flex items-center gap-1 text-rose-400 font-extrabold text-sm">
            <span className="text-[10px] text-rose-500/80">▼ BEARISH</span>
            <span className="text-base tracking-tight">{bearishCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

