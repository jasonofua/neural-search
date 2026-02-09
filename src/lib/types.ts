export interface SearchDocument {
  id: string;
  title: string;
  content: string;
  embedding?: number[];
  tags: string[];
  clusterId?: number;
  addedAt: Date;
  type: 'text' | 'image';
  imageUrl?: string;
}

export interface SearchResult {
  document: SearchDocument;
  score: number;
}

export interface Cluster {
  id: number;
  centroid: number[];
  documentIds: string[];
  label: string;
}

export interface SearchAnalytics {
  query: string;
  timestamp: Date;
  resultCount: number;
  clickedDocumentId?: string;
}

export interface Point2D {
  x: number;
  y: number;
  documentId: string;
  clusterId: number;
}
