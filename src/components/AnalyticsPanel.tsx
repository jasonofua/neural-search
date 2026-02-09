'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface AnalyticsEntry {
  query: string;
  timestamp: string;
  resultCount: number;
}

interface QueryCount {
  query: string;
  count: number;
}

interface DayCount {
  date: string;
  count: number;
}

export default function AnalyticsPanel() {
  const [topQueries, setTopQueries] = useState<QueryCount[]>([]);
  const [dailyCounts, setDailyCounts] = useState<DayCount[]>([]);
  const [totalSearches, setTotalSearches] = useState(0);

  const loadAnalytics = useCallback(() => {
    try {
      const raw = localStorage.getItem('neuralsearch_analytics');
      if (!raw) return;

      const entries: AnalyticsEntry[] = JSON.parse(raw);
      setTotalSearches(entries.length);

      // Count queries
      const queryCounts: Record<string, number> = {};
      for (let i = 0; i < entries.length; i++) {
        const q = entries[i].query.toLowerCase().trim();
        queryCounts[q] = (queryCounts[q] || 0) + 1;
      }

      const sortedQueries = Object.entries(queryCounts)
        .map(([query, count]) => ({ query, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      setTopQueries(sortedQueries);

      // Count by day (last 7 days)
      const dayCounts: Record<string, number> = {};
      const now = new Date();
      for (let d = 6; d >= 0; d--) {
        const date = new Date(now);
        date.setDate(date.getDate() - d);
        const key = date.toISOString().split('T')[0];
        dayCounts[key] = 0;
      }

      for (let i = 0; i < entries.length; i++) {
        const date = entries[i].timestamp.split('T')[0];
        if (dayCounts[date] !== undefined) {
          dayCounts[date]++;
        }
      }

      const dailyArr = Object.entries(dayCounts).map(([date, count]) => ({
        date,
        count,
      }));

      setDailyCounts(dailyArr);
    } catch {
      // localStorage may be unavailable
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
    const interval = setInterval(loadAnalytics, 5000);
    return () => clearInterval(interval);
  }, [loadAnalytics]);

  const maxDailyCount = Math.max(1, ...dailyCounts.map((d) => d.count));

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
        Analytics
      </h3>

      <div className="p-3 bg-gray-800/50 border border-gray-700/50 rounded-lg">
        <div className="text-2xl font-bold text-gray-100">{totalSearches}</div>
        <div className="text-xs text-gray-500">Total searches</div>
      </div>

      {/* Search activity - last 7 days */}
      {dailyCounts.length > 0 && (
        <div>
          <h4 className="text-xs font-medium text-gray-400 mb-2">
            Activity (7 days)
          </h4>
          <div className="flex items-end gap-1 h-16">
            {dailyCounts.map((day) => {
              const heightPct = maxDailyCount > 0 ? (day.count / maxDailyCount) * 100 : 0;
              return (
                <div
                  key={day.date}
                  className="flex-1 flex flex-col items-center gap-1"
                >
                  <div
                    className="w-full bg-blue-500/60 rounded-t transition-all duration-300 min-h-[2px]"
                    style={{ height: `${Math.max(heightPct, 3)}%` }}
                    title={`${day.date}: ${day.count} searches`}
                  />
                  <span className="text-[9px] text-gray-600">
                    {day.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Popular queries */}
      {topQueries.length > 0 && (
        <div>
          <h4 className="text-xs font-medium text-gray-400 mb-2">
            Popular Queries
          </h4>
          <div className="space-y-1.5">
            {topQueries.map((item) => {
              const maxCount = topQueries[0].count;
              const widthPct = (item.count / maxCount) * 100;
              return (
                <div key={item.query} className="relative">
                  <div
                    className="absolute inset-y-0 left-0 bg-blue-900/30 rounded"
                    style={{ width: `${widthPct}%` }}
                  />
                  <div className="relative flex items-center justify-between px-2 py-1">
                    <span className="text-xs text-gray-300 truncate mr-2">
                      {item.query}
                    </span>
                    <span className="text-xs text-gray-500 font-mono flex-shrink-0">
                      {item.count}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {topQueries.length === 0 && totalSearches === 0 && (
        <div className="text-xs text-gray-600 text-center py-4">
          Search analytics will appear here
        </div>
      )}
    </div>
  );
}
