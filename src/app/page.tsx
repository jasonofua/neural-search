'use client';

import React, { useState, useEffect, useCallback } from 'react';
import SearchInterface from '@/components/SearchInterface';
import ClusterMap from '@/components/ClusterMap';
import FacetedFilters, { FilterState } from '@/components/FacetedFilters';
import BulkImport from '@/components/BulkImport';
import DocumentDetail from '@/components/DocumentDetail';
import AnalyticsPanel from '@/components/AnalyticsPanel';
import { SearchDocument, Cluster, Point2D } from '@/lib/types';

export default function Home() {
  const [documents, setDocuments] = useState<SearchDocument[]>([]);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [points, setPoints] = useState<Point2D[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<SearchDocument | null>(null);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [clustering, setClustering] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    selectedClusters: [],
    selectedTags: [],
    threshold: 0,
    dateFrom: '',
    dateTo: '',
  });

  // Load documents
  const fetchDocuments = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Re-cluster
  const handleRecluster = useCallback(async () => {
    setClustering(true);
    try {
      const res = await fetch('/api/cluster', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setClusters(data.clusters || []);
        setPoints(data.points || []);
        // Refresh documents to get updated cluster IDs
        await fetchDocuments();
      }
    } catch (err) {
      console.error('Clustering failed:', err);
    } finally {
      setClustering(false);
    }
  }, [fetchDocuments]);

  // Handle document click
  const handleDocumentClick = useCallback(
    (docOrId: SearchDocument | string) => {
      if (typeof docOrId === 'string') {
        const found = documents.find((d) => d.id === docOrId);
        setSelectedDocument(found || null);
      } else {
        setSelectedDocument(docOrId);
      }
    },
    [documents]
  );

  // Build document titles map for ClusterMap
  const documentTitles: Record<string, string> = {};
  for (let i = 0; i < documents.length; i++) {
    documentTitles[documents[i].id] = documents[i].title;
  }

  // Collect all unique tags
  const allTagsSet: Record<string, boolean> = {};
  for (let i = 0; i < documents.length; i++) {
    for (let t = 0; t < documents[i].tags.length; t++) {
      allTagsSet[documents[i].tags[t]] = true;
    }
  }
  const availableTags = Object.keys(allTagsSet).sort();

  // Determine active cluster filter for search
  const activeClusterId =
    filters.selectedClusters.length === 1 ? filters.selectedClusters[0] : undefined;

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Gradient icon */}
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center">
              <svg
                className="w-5 h-5 text-white"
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
            <div>
              <h1 className="text-xl font-bold text-gray-100">NeuralSearch</h1>
              <p className="text-xs text-gray-500">
                AI-Powered Semantic Search with Clustering
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">
              {documents.length} document{documents.length !== 1 ? 's' : ''}
            </span>
            <button
              onClick={handleRecluster}
              disabled={clustering || documents.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-800 disabled:text-gray-600 text-white text-sm font-medium rounded-lg transition-colors"
            >
              {clustering ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Clustering...
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Re-cluster
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main content - 3 columns */}
      <div className="max-w-[1800px] mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_340px] gap-6">
          {/* Left Column: Filters + Analytics */}
          <aside className="space-y-6">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <FacetedFilters
                filters={filters}
                onChange={setFilters}
                clusters={clusters}
                availableTags={availableTags}
              />
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <AnalyticsPanel />
            </div>
          </aside>

          {/* Center Column: Search + Bulk Import */}
          <main className="space-y-6">
            {/* Search */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <SearchInterface
                onResultClick={handleDocumentClick}
                clusterId={activeClusterId}
                threshold={filters.threshold > 0 ? filters.threshold : undefined}
                tags={filters.selectedTags.length > 0 ? filters.selectedTags : undefined}
                dateFrom={filters.dateFrom || undefined}
                dateTo={filters.dateTo || undefined}
              />
            </div>

            {/* Bulk Import (collapsible) */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <button
                onClick={() => setBulkImportOpen(!bulkImportOpen)}
                className="w-full flex items-center justify-between px-5 py-3 hover:bg-gray-800/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                    />
                  </svg>
                  <span className="text-sm font-medium text-gray-300">
                    Bulk Import Documents
                  </span>
                </div>
                <svg
                  className={`w-4 h-4 text-gray-500 transition-transform ${
                    bulkImportOpen ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              {bulkImportOpen && (
                <div className="px-5 pb-5 border-t border-gray-800">
                  <div className="pt-4">
                    <BulkImport
                      onImportComplete={() => {
                        fetchDocuments();
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Document list */}
            {loadingDocs && (
              <div className="text-center py-8 text-gray-500">
                <div className="w-6 h-6 border-2 border-gray-600 border-t-blue-500 rounded-full animate-spin mx-auto mb-2" />
                Loading documents...
              </div>
            )}

            {!loadingDocs && documents.length === 0 && (
              <div className="text-center py-12 text-gray-600">
                <svg
                  className="w-16 h-16 mx-auto mb-4 text-gray-800"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
                <p className="text-lg font-medium text-gray-500">No documents yet</p>
                <p className="text-sm mt-1">
                  Use Bulk Import above to add documents and start searching
                </p>
              </div>
            )}
          </main>

          {/* Right Column: Cluster Map + Document Detail */}
          <aside className="space-y-6">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">
                Cluster Visualization
              </h3>
              <div className="h-[300px]">
                <ClusterMap
                  points={points}
                  clusters={clusters}
                  onDocumentClick={(id) => handleDocumentClick(id)}
                  documentTitles={documentTitles}
                />
              </div>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">
                Document Detail
              </h3>
              <DocumentDetail
                document={selectedDocument}
                onClose={() => setSelectedDocument(null)}
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
