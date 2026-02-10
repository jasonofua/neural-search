import { NextRequest, NextResponse } from 'next/server';
import { HfInference } from '@huggingface/inference';
import vectorStore from '@/lib/vectorstore';

const hf = new HfInference(process.env.HUGGINGFACE_API_TOKEN);
const MODEL = 'sentence-transformers/all-MiniLM-L6-v2';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, topK = 10, clusterId, threshold, tags, dateFrom, dateTo } = body;

    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { error: 'Query string is required' },
        { status: 400 }
      );
    }

    // Get query embedding
    const embeddingResult = await hf.featureExtraction({
      model: MODEL,
      inputs: query,
    });
    const queryEmbedding = Array.isArray(embeddingResult) && Array.isArray(embeddingResult[0])
      ? (embeddingResult[0] as number[])
      : (embeddingResult as number[]);

    // Search with filters
    const filters: {
      clusterId?: number;
      threshold?: number;
      tags?: string[];
      dateFrom?: string;
      dateTo?: string;
    } = {};
    if (clusterId !== undefined) filters.clusterId = clusterId;
    if (threshold !== undefined) filters.threshold = threshold;
    if (tags && Array.isArray(tags) && tags.length > 0) filters.tags = tags;
    if (dateFrom) filters.dateFrom = dateFrom;
    if (dateTo) filters.dateTo = dateTo;

    const results = vectorStore.search(queryEmbedding, topK, filters);

    // Strip embeddings from results to reduce payload
    const cleanResults = results.map((r) => ({
      document: {
        ...r.document,
        embedding: undefined,
      },
      score: r.score,
    }));

    return NextResponse.json({ results: cleanResults });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
