import { NextRequest, NextResponse } from 'next/server';
import { HfInference } from '@huggingface/inference';

const hf = new HfInference(process.env.HUGGINGFACE_API_TOKEN);
const MODEL = 'sentence-transformers/all-MiniLM-L6-v2';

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
        embeddings.push(result as unknown as number[]);
      }
      return NextResponse.json({ embeddings });
    }

    if (body.text && typeof body.text === 'string') {
      const result = await hf.featureExtraction({
        model: MODEL,
        inputs: body.text,
      });
      return NextResponse.json({ embedding: result as unknown as number[] });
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
