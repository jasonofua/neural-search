import { NextRequest, NextResponse } from 'next/server';
import { HfInference } from '@huggingface/inference';

const hf = new HfInference(process.env.HUGGINGFACE_API_TOKEN);
const MODEL = 'sentence-transformers/all-MiniLM-L6-v2';

// featureExtraction may return number[] or number[][] depending on model/input
function flattenEmbedding(result: unknown): number[] {
  if (Array.isArray(result) && result.length > 0) {
    if (Array.isArray(result[0])) {
      // Nested array — take the first row (sentence-transformers returns [[...]])
      return result[0] as number[];
    }
    return result as number[];
  }
  throw new Error('Unexpected embedding format');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (body.texts && Array.isArray(body.texts)) {
      const embeddings: number[][] = [];
      for (let i = 0; i < body.texts.length; i++) {
        const result = await hf.featureExtraction({
          model: MODEL,
          inputs: body.texts[i],
        });
        embeddings.push(flattenEmbedding(result));
      }
      return NextResponse.json({ embeddings });
    }

    if (body.text && typeof body.text === 'string') {
      const result = await hf.featureExtraction({
        model: MODEL,
        inputs: body.text,
      });
      return NextResponse.json({ embedding: flattenEmbedding(result) });
    }

    return NextResponse.json(
      { error: 'Provide either "text" (string) or "texts" (string[])' },
      { status: 400 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
