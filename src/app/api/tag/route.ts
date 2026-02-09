import { NextRequest, NextResponse } from 'next/server';
import { HfInference } from '@huggingface/inference';

const hf = new HfInference(process.env.HUGGINGFACE_API_TOKEN);
const MODEL = 'facebook/bart-large-mnli';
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text } = body;

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Text string is required' },
        { status: 400 }
      );
    }

    const result = await hf.zeroShotClassification({
      model: MODEL,
      inputs: text,
      parameters: { candidate_labels: CANDIDATE_LABELS },
    });

    if (!result || !Array.isArray(result)) {
      return NextResponse.json({ tags: [] });
    }

    // Result is ZeroShotClassificationOutputElement[] = { label, score }[]
    const tags: { label: string; score: number }[] = [];
    for (let i = 0; i < result.length; i++) {
      tags.push({ label: result[i].label, score: result[i].score });
    }

    return NextResponse.json({ tags });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
