'use client';

import React, { useState, useCallback } from 'react';

interface ParsedDoc {
  title: string;
  content: string;
  type?: string;
  imageUrl?: string;
}

interface BulkImportProps {
  onImportComplete: () => void;
}

function parseCSV(text: string): ParsedDoc[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];

  const docs: ParsedDoc[] = [];

  // Parse header-less or header CSV
  const firstLine = lines[0].toLowerCase().trim();
  const hasHeader = firstLine.includes('title') && firstLine.includes('content');
  const startIdx = hasHeader ? 1 : 0;

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Simple CSV parsing that handles quoted fields
    const fields: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '"') {
        if (inQuotes && c + 1 < line.length && line[c + 1] === '"') {
          current += '"';
          c++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        fields.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    fields.push(current.trim());

    if (fields.length >= 2) {
      docs.push({
        title: fields[0],
        content: fields[1],
      });
    }
  }

  return docs;
}

function parseJSON(text: string): ParsedDoc[] {
  // Strip control characters (newlines/tabs inside string values) that break JSON.parse
  const cleaned = text.replace(/[\x00-\x1F\x7F]/g, (ch) =>
    ch === '\n' || ch === '\r' || ch === '\t' ? ' ' : ''
  );
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) {
    throw new Error('JSON must be an array of documents');
  }

  return parsed.map((item: Record<string, unknown>) => {
    if (!item.title || !item.content) {
      throw new Error('Each document must have "title" and "content" fields');
    }
    return {
      title: String(item.title),
      content: String(item.content),
      type: item.type ? String(item.type) : undefined,
      imageUrl: item.imageUrl ? String(item.imageUrl) : undefined,
    };
  });
}

export default function BulkImport({ onImportComplete }: BulkImportProps) {
  const [format, setFormat] = useState<'json' | 'csv'>('json');
  const [inputText, setInputText] = useState('');
  const [preview, setPreview] = useState<ParsedDoc[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [importError, setImportError] = useState<string | null>(null);
  const [importedCount, setImportedCount] = useState(0);

  const handleParse = useCallback(() => {
    setParseError(null);
    setPreview([]);

    if (!inputText.trim()) {
      setParseError('Please paste some data first');
      return;
    }

    try {
      const docs = format === 'json' ? parseJSON(inputText) : parseCSV(inputText);
      if (docs.length === 0) {
        setParseError('No valid documents found in the input');
        return;
      }
      setPreview(docs);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to parse input');
    }
  }, [inputText, format]);

  const handleImport = useCallback(async () => {
    if (preview.length === 0) return;

    setImporting(true);
    setImportError(null);
    setProgress(0);
    setImportedCount(0);

    let successCount = 0;
    const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

    for (let i = 0; i < preview.length; i++) {
      let retries = 0;
      const maxRetries = 2;
      let success = false;

      while (retries <= maxRetries && !success) {
        try {
          const res = await fetch('/api/documents', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: preview[i].title,
              content: preview[i].content,
              type: preview[i].type || 'text',
              imageUrl: preview[i].imageUrl,
            }),
          });

          if (res.status === 429 && retries < maxRetries) {
            // Rate limited — wait with exponential backoff
            retries++;
            await delay(1000 * Math.pow(2, retries));
            continue;
          }

          if (!res.ok) {
            const data = await res.json();
            console.error(`Failed to import "${preview[i].title}":`, data.error);
          } else {
            successCount++;
            success = true;
          }
          break;
        } catch (err) {
          if (retries < maxRetries) {
            retries++;
            await delay(1000 * Math.pow(2, retries));
            continue;
          }
          console.error(`Failed to import "${preview[i].title}":`, err);
          break;
        }
      }

      setProgress(((i + 1) / preview.length) * 100);
      setImportedCount(successCount);

      // Small delay between requests to avoid rate limiting
      if (i < preview.length - 1) {
        await delay(300);
      }
    }

    setImporting(false);

    if (successCount === preview.length) {
      setPreview([]);
      setInputText('');
      onImportComplete();
    } else if (successCount > 0) {
      setImportError(
        `Imported ${successCount} of ${preview.length} documents. Some failed.`
      );
      onImportComplete();
    } else {
      setImportError('All imports failed. Check your API configuration.');
    }
  }, [preview, onImportComplete]);

  return (
    <div className="space-y-4">
      {/* Format selector */}
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-400">Format:</span>
        <button
          onClick={() => setFormat('json')}
          className={`px-3 py-1 text-sm rounded-lg transition-colors ${
            format === 'json'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:text-gray-200'
          }`}
        >
          JSON
        </button>
        <button
          onClick={() => setFormat('csv')}
          className={`px-3 py-1 text-sm rounded-lg transition-colors ${
            format === 'csv'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:text-gray-200'
          }`}
        >
          CSV
        </button>
      </div>

      {/* Input */}
      <textarea
        value={inputText}
        onChange={(e) => {
          setInputText(e.target.value);
          setPreview([]);
          setParseError(null);
        }}
        placeholder={
          format === 'json'
            ? '[{ "title": "Doc title", "content": "Doc content" }]'
            : 'title,content\n"My Title","My content here"'
        }
        className="w-full h-32 px-3 py-2 bg-gray-800 border border-gray-700 rounded-xl text-sm text-gray-300 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono resize-none"
      />

      {/* Parse error */}
      {parseError && (
        <div className="p-2 bg-red-900/30 border border-red-700 rounded-lg text-red-300 text-sm">
          {parseError}
        </div>
      )}

      {/* Parse button */}
      {preview.length === 0 && (
        <button
          onClick={handleParse}
          disabled={!inputText.trim()}
          className="w-full py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-gray-200 rounded-lg text-sm font-medium transition-colors"
        >
          Preview Documents
        </button>
      )}

      {/* Preview */}
      {preview.length > 0 && !importing && (
        <div>
          <div className="text-sm text-gray-400 mb-2">
            {preview.length} document{preview.length !== 1 ? 's' : ''} ready to import:
          </div>
          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
            {preview.map((doc, i) => (
              <div
                key={i}
                className="p-2 bg-gray-800/50 border border-gray-700/50 rounded-lg"
              >
                <div className="text-sm text-gray-200 font-medium truncate">
                  {doc.title}
                </div>
                <div className="text-xs text-gray-500 truncate mt-0.5">
                  {doc.content.slice(0, 100)}
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleImport}
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Import All
            </button>
            <button
              onClick={() => {
                setPreview([]);
                setImportError(null);
              }}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg text-sm transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Progress bar */}
      {importing && (
        <div>
          <div className="flex items-center justify-between text-sm text-gray-400 mb-2">
            <span>Importing documents...</span>
            <span>
              {importedCount}/{preview.length}
            </span>
          </div>
          <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Import error */}
      {importError && (
        <div className="p-2 bg-yellow-900/30 border border-yellow-700 rounded-lg text-yellow-300 text-sm">
          {importError}
        </div>
      )}
    </div>
  );
}
