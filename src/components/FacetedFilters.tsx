'use client';

import React from 'react';
import { Cluster } from '@/lib/types';

export interface FilterState {
  selectedClusters: number[];
  selectedTags: string[];
  threshold: number;
  dateFrom: string;
  dateTo: string;
}

interface FacetedFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  clusters: Cluster[];
  availableTags: string[];
}

export default function FacetedFilters({
  filters,
  onChange,
  clusters,
  availableTags,
}: FacetedFiltersProps) {
  const handleClusterToggle = (clusterId: number) => {
    const current = filters.selectedClusters;
    const idx = current.indexOf(clusterId);
    if (idx >= 0) {
      const next = [...current];
      next.splice(idx, 1);
      onChange({ ...filters, selectedClusters: next });
    } else {
      onChange({ ...filters, selectedClusters: [...current, clusterId] });
    }
  };

  const handleTagToggle = (tag: string) => {
    const current = filters.selectedTags;
    const idx = current.indexOf(tag);
    if (idx >= 0) {
      const next = [...current];
      next.splice(idx, 1);
      onChange({ ...filters, selectedTags: next });
    } else {
      onChange({ ...filters, selectedTags: [...current, tag] });
    }
  };

  const handleThresholdChange = (value: number) => {
    onChange({ ...filters, threshold: value });
  };

  const handleDateFromChange = (value: string) => {
    onChange({ ...filters, dateFrom: value });
  };

  const handleDateToChange = (value: string) => {
    onChange({ ...filters, dateTo: value });
  };

  const handleClearAll = () => {
    onChange({
      selectedClusters: [],
      selectedTags: [],
      threshold: 0,
      dateFrom: '',
      dateTo: '',
    });
  };

  const hasActiveFilters =
    filters.selectedClusters.length > 0 ||
    filters.selectedTags.length > 0 ||
    filters.threshold > 0 ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
          Filters
        </h3>
        {hasActiveFilters && (
          <button
            onClick={handleClearAll}
            className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Cluster Filter */}
      {clusters.length > 0 && (
        <div>
          <h4 className="text-xs font-medium text-gray-400 mb-2">Clusters</h4>
          <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
            {clusters.map((cluster) => (
              <label
                key={cluster.id}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={filters.selectedClusters.includes(cluster.id)}
                  onChange={() => handleClusterToggle(cluster.id)}
                  className="w-3.5 h-3.5 rounded border-gray-600 bg-gray-800 text-blue-500 focus:ring-blue-500 focus:ring-offset-0"
                />
                <span className="text-sm text-gray-400 group-hover:text-gray-200 transition-colors truncate">
                  {cluster.label}
                </span>
                <span className="text-xs text-gray-600 ml-auto flex-shrink-0">
                  {cluster.documentIds.length}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Tag Filter */}
      {availableTags.length > 0 && (
        <div>
          <h4 className="text-xs font-medium text-gray-400 mb-2">Tags</h4>
          <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
            {availableTags.map((tag) => (
              <label
                key={tag}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={filters.selectedTags.includes(tag)}
                  onChange={() => handleTagToggle(tag)}
                  className="w-3.5 h-3.5 rounded border-gray-600 bg-gray-800 text-blue-500 focus:ring-blue-500 focus:ring-offset-0"
                />
                <span className="text-sm text-gray-400 group-hover:text-gray-200 transition-colors">
                  {tag}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Similarity Threshold */}
      <div>
        <h4 className="text-xs font-medium text-gray-400 mb-2">
          Similarity Threshold
        </h4>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(filters.threshold * 100)}
            onChange={(e) => handleThresholdChange(Number(e.target.value) / 100)}
            className="flex-1 h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
          <span className="text-sm text-gray-400 font-mono w-12 text-right">
            {Math.round(filters.threshold * 100)}%
          </span>
        </div>
      </div>

      {/* Date Range */}
      <div>
        <h4 className="text-xs font-medium text-gray-400 mb-2">Date Range</h4>
        <div className="space-y-2">
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => handleDateFromChange(e.target.value)}
            className="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="From"
          />
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => handleDateToChange(e.target.value)}
            className="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="To"
          />
        </div>
      </div>
    </div>
  );
}
