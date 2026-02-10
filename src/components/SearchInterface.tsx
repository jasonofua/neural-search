'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { SearchDocument } from '@/lib/types';

interface SearchResultItem {
  document: SearchDocument;
  score: number;
}

interface SearchInterfaceProps {
  onResultClick?: (doc: SearchDocument) => void;
  clusterId?: number;
  threshold?: number;
  tags?: string[];
  dateFrom?: string;
  dateTo?: string;
}

function highlightText(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  const words = query.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return text;

  const pattern = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const regex = new RegExp(`(${pattern})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, i) => {
    if (regex.test(part)) {
      return (
        <mark key={i} className="bg-yellow-500/30 text-yellow-200 rounded px-0.5">
          {part}
        </mark>
      );
    }
    return part;
  });
}

export default function SearchInterface({
  onResultClick,
  clusterId,
  threshold,
  tags,
  dateFrom,
  dateTo,
}: SearchInterfaceProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const doSearch = useCallback(
    async (searchQuery: string) => {
      if (!searchQuery.trim()) {
        setResults([]);
        setSearched(false);
        return;
      }

      setLoading(true);
      setError(null);
      setSearched(true);

      try {
        const payload: Record<string, unknown> = {
          query: searchQuery,
          topK: 20,
        };
        if (clusterId !== undefined) payload.clusterId = clusterId;
        if (threshold !== undefined) payload.threshold = threshold;
        if (tags && tags.length > 0) payload.tags = tags;
        if (dateFrom) payload.dateFrom = dateFrom;
        if (dateTo) payload.dateTo = dateTo;

        const res = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Search failed');
        }

        const data = await res.json();
        setResults(data.results || []);

        // Track analytics in localStorage
        try {
          const analytics = JSON.parse(localStorage.getItem('neuralsearch_analytics') || '[]');
          analytics.push({
            query: searchQuery,
            timestamp: new Date().toISOString(),
            resultCount: (data.results || []).length,
          });
          // Keep last 500 entries
          if (analytics.length > 500) analytics.splice(0, analytics.length - 500);
          localStorage.setItem('neuralsearch_analytics', JSON.stringify(analytics));
        } catch {
          // localStorage may be unavailable
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed');
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [clusterId, threshold, tags, dateFrom, dateTo]
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      doSearch(query);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, doSearch]);

  return (
    <div className="w-full">
      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
          <svg
            className="w-5 h-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search documents semantically..."
          className="w-full pl-12 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        />
        {loading && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-4">
            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mt-3 p-3 bg-red-900/30 border border-red-700 rounded-lg text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Results */}
      <div className="mt-4 space-y-3">
        {searched && !loading && results.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No results found for &ldquo;{query}&rdquo;
          </div>
        )}

        {results.map((result) => (
          <button
            key={result.document.id}
            onClick={() => onResultClick?.(result.document)}
            className="w-full text-left p-4 bg-gray-800/50 hover:bg-gray-800 border border-gray-700/50 hover:border-gray-600 rounded-xl transition-all group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-100 group-hover:text-blue-400 transition-colors truncate">
                  {highlightText(result.document.title, query)}
                </h3>
                <p className="mt-1 text-sm text-gray-400 line-clamp-2">
                  {highlightText(
                    result.document.content.slice(0, 200),
                    query
                  )}
                </p>
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  {result.document.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 text-xs rounded-full bg-blue-900/40 text-blue-300 border border-blue-800/50"
                    >
                      {tag}
                    </span>
                  ))}
                  {result.document.clusterId !== undefined && (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-purple-900/40 text-purple-300 border border-purple-800/50">
                      Cluster {result.document.clusterId}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex-shrink-0 text-right">
                <div className="text-sm font-mono text-green-400">
                  {(result.score * 100).toFixed(1)}%
                </div>
                <div className="text-xs text-gray-500">similarity</div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
