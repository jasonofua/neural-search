import { NextRequest, NextResponse } from 'next/server';
import { HfInference } from '@huggingface/inference';
import { v4 as uuidv4 } from 'uuid';
import vectorStore from '@/lib/vectorstore';
import { SearchDocument } from '@/lib/types';

const hf = new HfInference(process.env.HUGGINGFACE_API_TOKEN);
const EMBED_MODEL = 'sentence-transformers/all-MiniLM-L6-v2';
const ZSC_MODEL = 'facebook/bart-large-mnli';
const CANDIDATE_LABELS = [
  'technology',
  'science',
  'business',
  'health',
  'politics',
  'entertainment',
  'sports',
  'education',
  'environment',
  'finance',
];

export async function GET() {
  try {
    const documents = vectorStore.getAllDocuments();
    // Strip embeddings to save bandwidth
    const cleaned = documents.map((doc) => ({
      ...doc,
      embedding: undefined,
    }));
    return NextResponse.json({ documents: cleaned });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, content, type = 'text', imageUrl } = body;

    if (!title || !content) {
      return NextResponse.json(
        { error: 'Title and content are required' },
        { status: 400 }
      );
    }

    // Compute embedding
    const embeddingResult = await hf.featureExtraction({
      model: EMBED_MODEL,
      inputs: content,
    });
    // featureExtraction may return number[] or number[][] depending on model
    const embedding = Array.isArray(embeddingResult) && Array.isArray(embeddingResult[0])
      ? (embeddingResult[0] as number[])
      : (embeddingResult as number[]);

    // Auto-tag via zero-shot classification
    let tags: string[] = [];
    try {
      const zscResult = await hf.zeroShotClassification({
        model: ZSC_MODEL,
        inputs: title + '. ' + content.slice(0, 500),
        parameters: { candidate_labels: CANDIDATE_LABELS },
      });

      if (zscResult && Array.isArray(zscResult)) {
        // Result is ZeroShotClassificationOutputElement[] = { label, score }[]
        for (let i = 0; i < zscResult.length; i++) {
          if (zscResult[i].score > 0.1) {
            tags.push(zscResult[i].label);
          }
          if (tags.length >= 3) break;
        }
      }
    } catch {
      // If zero-shot fails, still save the document without tags
      tags = [];
    }

    const doc: SearchDocument = {
      id: uuidv4(),
      title,
      content,
      embedding,
      tags,
      addedAt: new Date(),
      type: type as 'text' | 'image',
      imageUrl: imageUrl || undefined,
    };

    vectorStore.addDocuments([doc]);

    return NextResponse.json({
      document: { ...doc, embedding: undefined },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Document ID is required' },
        { status: 400 }
      );
    }

    const removed = vectorStore.removeDocument(id);
    if (!removed) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
