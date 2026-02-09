import { SearchDocument, SearchResult } from './types';

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  return dotProduct / denominator;
}

class VectorStore {
  private documents: Map<string, SearchDocument> = new Map();

  addDocuments(docs: SearchDocument[]): void {
    for (let i = 0; i < docs.length; i++) {
      this.documents.set(docs[i].id, docs[i]);
    }
  }

  search(
    queryEmbedding: number[],
    topK: number,
    filters?: { clusterId?: number; threshold?: number }
  ): SearchResult[] {
    const results: SearchResult[] = [];
    const docEntries = Array.from(this.documents.entries());

    for (let i = 0; i < docEntries.length; i++) {
      const [, doc] = docEntries[i];
      if (!doc.embedding) continue;

      if (filters?.clusterId !== undefined && doc.clusterId !== filters.clusterId) {
        continue;
      }

      const score = cosineSimilarity(queryEmbedding, doc.embedding);

      if (filters?.threshold !== undefined && score < filters.threshold) {
        continue;
      }

      results.push({ document: doc, score });
    }

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topK);
  }

  removeDocument(id: string): boolean {
    return this.documents.delete(id);
  }

  getAllDocuments(): SearchDocument[] {
    return Array.from(this.documents.values());
  }

  getDocument(id: string): SearchDocument | undefined {
    return this.documents.get(id);
  }

  updateDocument(id: string, updates: Partial<SearchDocument>): void {
    const doc = this.documents.get(id);
    if (doc) {
      this.documents.set(id, { ...doc, ...updates });
    }
  }

  size(): number {
    return this.documents.size;
  }
}

const vectorStore = new VectorStore();
export default vectorStore;
