import { SearchDocument, Cluster } from './types';

function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

function addVectors(a: number[], b: number[]): number[] {
  const result: number[] = new Array(a.length);
  for (let i = 0; i < a.length; i++) {
    result[i] = a[i] + b[i];
  }
  return result;
}

function scaleVector(v: number[], scalar: number): number[] {
  const result: number[] = new Array(v.length);
  for (let i = 0; i < v.length; i++) {
    result[i] = v[i] * scalar;
  }
  return result;
}

function zeroVector(dims: number): number[] {
  const result: number[] = new Array(dims);
  for (let i = 0; i < dims; i++) {
    result[i] = 0;
  }
  return result;
}

export function kMeans(
  vectors: number[][],
  k: number,
  maxIterations: number = 100
): { assignments: number[]; centroids: number[][] } {
  if (vectors.length === 0) {
    return { assignments: [], centroids: [] };
  }

  const n = vectors.length;
  const dims = vectors[0].length;
  k = Math.min(k, n);

  // Random centroid initialization: pick k distinct random vectors
  const indices: number[] = [];
  const usedIndices = new Set<number>();
  while (indices.length < k) {
    const idx = Math.floor(Math.random() * n);
    if (!usedIndices.has(idx)) {
      usedIndices.add(idx);
      indices.push(idx);
    }
  }
  const centroids: number[][] = indices.map((idx) => [...vectors[idx]]);

  let assignments: number[] = new Array(n).fill(0);

  for (let iter = 0; iter < maxIterations; iter++) {
    // Assignment step
    const newAssignments: number[] = new Array(n);
    for (let i = 0; i < n; i++) {
      let minDist = Infinity;
      let minIdx = 0;
      for (let j = 0; j < k; j++) {
        const dist = euclideanDistance(vectors[i], centroids[j]);
        if (dist < minDist) {
          minDist = dist;
          minIdx = j;
        }
      }
      newAssignments[i] = minIdx;
    }

    // Check convergence
    let changed = false;
    for (let i = 0; i < n; i++) {
      if (newAssignments[i] !== assignments[i]) {
        changed = true;
        break;
      }
    }
    assignments = newAssignments;

    if (!changed) break;

    // Update step
    const sums: number[][] = [];
    const counts: number[] = new Array(k).fill(0);
    for (let j = 0; j < k; j++) {
      sums.push(zeroVector(dims));
    }

    for (let i = 0; i < n; i++) {
      const cluster = assignments[i];
      sums[cluster] = addVectors(sums[cluster], vectors[i]);
      counts[cluster]++;
    }

    for (let j = 0; j < k; j++) {
      if (counts[j] > 0) {
        centroids[j] = scaleVector(sums[j], 1 / counts[j]);
      }
    }
  }

  return { assignments, centroids };
}

function getCommonWords(texts: string[], topN: number = 3): string {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'shall', 'can', 'need', 'dare',
    'it', 'its', 'this', 'that', 'these', 'those', 'i', 'me', 'my',
    'we', 'our', 'you', 'your', 'he', 'him', 'his', 'she', 'her',
    'they', 'them', 'their', 'what', 'which', 'who', 'whom', 'when',
    'where', 'why', 'how', 'not', 'no', 'nor', 'as', 'if', 'then',
    'than', 'too', 'very', 'just', 'about', 'also', 'so', 'more',
  ]);

  const wordCounts: Record<string, number> = {};
  for (let t = 0; t < texts.length; t++) {
    const words = texts[t].toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
    for (let w = 0; w < words.length; w++) {
      const word = words[w];
      if (word.length > 2 && !stopWords.has(word)) {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      }
    }
  }

  const entries = Object.entries(wordCounts);
  entries.sort((a, b) => b[1] - a[1]);
  const topWords = entries.slice(0, topN).map((e) => e[0]);
  return topWords.length > 0 ? topWords.join(', ') : 'Miscellaneous';
}

export function assignClusters(documents: SearchDocument[], k?: number): Cluster[] {
  const docsWithEmbeddings = documents.filter((d) => d.embedding && d.embedding.length > 0);

  if (docsWithEmbeddings.length === 0) {
    return [];
  }

  // Auto-determine k using sqrt(n/2) heuristic
  const autoK = k ?? Math.max(2, Math.round(Math.sqrt(docsWithEmbeddings.length / 2)));
  const effectiveK = Math.min(autoK, docsWithEmbeddings.length);

  const vectors = docsWithEmbeddings.map((d) => d.embedding as number[]);
  const { assignments, centroids } = kMeans(vectors, effectiveK);

  // Build clusters
  const clusterMap: Record<number, string[]> = {};
  const clusterTexts: Record<number, string[]> = {};

  for (let i = 0; i < docsWithEmbeddings.length; i++) {
    const clusterId = assignments[i];
    if (!clusterMap[clusterId]) {
      clusterMap[clusterId] = [];
      clusterTexts[clusterId] = [];
    }
    clusterMap[clusterId].push(docsWithEmbeddings[i].id);
    clusterTexts[clusterId].push(
      docsWithEmbeddings[i].title + ' ' + docsWithEmbeddings[i].content
    );
  }

  const clusters: Cluster[] = [];
  const clusterIds = Object.keys(clusterMap).map(Number);

  for (let c = 0; c < clusterIds.length; c++) {
    const cid = clusterIds[c];
    clusters.push({
      id: cid,
      centroid: centroids[cid] || [],
      documentIds: clusterMap[cid],
      label: getCommonWords(clusterTexts[cid]),
    });
  }

  return clusters;
}
