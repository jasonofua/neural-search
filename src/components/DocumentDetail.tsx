'use client';

import React from 'react';
import { SearchDocument } from '@/lib/types';

interface DocumentDetailProps {
  document: SearchDocument | null;
  onClose?: () => void;
}

export default function DocumentDetail({ document, onClose }: DocumentDetailProps) {
  if (!document) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 py-12">
        <svg
          className="w-12 h-12 mb-3 text-gray-700"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <p className="text-sm">Select a document to view details</p>
      </div>
    );
  }

  const addedDate =
    document.addedAt instanceof Date
      ? document.addedAt
      : new Date(document.addedAt);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-lg font-semibold text-gray-100 leading-tight">
          {document.title}
        </h3>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Type badge */}
      <div className="flex items-center gap-2">
        <span
          className={`px-2 py-0.5 text-xs rounded-full ${
            document.type === 'image'
              ? 'bg-pink-900/40 text-pink-300 border border-pink-800/50'
              : 'bg-gray-700 text-gray-300 border border-gray-600'
          }`}
        >
          {document.type === 'image' ? 'Image' : 'Text'}
        </span>
        {document.clusterId !== undefined && (
          <span className="px-2 py-0.5 text-xs rounded-full bg-purple-900/40 text-purple-300 border border-purple-800/50">
            Cluster {document.clusterId}
          </span>
        )}
      </div>

      {/* Image */}
      {document.imageUrl && (
        <div className="rounded-lg overflow-hidden border border-gray-700">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={document.imageUrl}
            alt={document.title}
            className="w-full h-auto max-h-48 object-cover"
          />
        </div>
      )}

      {/* Content */}
      <div className="p-3 bg-gray-800/50 border border-gray-700/50 rounded-lg">
        <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
          {document.content}
        </p>
      </div>

      {/* Tags */}
      {document.tags.length > 0 && (
        <div>
          <h4 className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
            Tags
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {document.tags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 text-xs rounded-full bg-blue-900/40 text-blue-300 border border-blue-800/50"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Metadata */}
      <div className="pt-3 border-t border-gray-800">
        <h4 className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
          Metadata
        </h4>
        <div className="space-y-1.5 text-xs text-gray-500">
          <div className="flex justify-between">
            <span>ID</span>
            <span className="font-mono text-gray-400">{document.id.slice(0, 12)}...</span>
          </div>
          <div className="flex justify-between">
            <span>Added</span>
            <span className="text-gray-400">
              {addedDate.toLocaleDateString()} {addedDate.toLocaleTimeString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Content Length</span>
            <span className="text-gray-400">{document.content.length} chars</span>
          </div>
          {document.embedding && (
            <div className="flex justify-between">
              <span>Embedding Dims</span>
              <span className="text-gray-400">{document.embedding.length}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
