/**
 * Simplified t-SNE implementation for dimensionality reduction.
 * Reduces high-dimensional vectors to 2D points for visualization.
 */

function squaredEuclidean(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return sum;
}

function computePairwiseAffinities(
  vectors: number[][],
  perplexity: number
): number[][] {
  const n = vectors.length;
  const P: number[][] = [];
  for (let i = 0; i < n; i++) {
    P.push(new Array(n).fill(0));
  }

  const targetEntropy = Math.log(perplexity);

  for (let i = 0; i < n; i++) {
    // Binary search for sigma that gives desired perplexity
    let sigmaMin = 1e-10;
    let sigmaMax = 1e4;
    let sigma = 1.0;

    for (let attempt = 0; attempt < 50; attempt++) {
      sigma = (sigmaMin + sigmaMax) / 2;
      const twoSigmaSq = 2 * sigma * sigma;

      // Compute conditional probabilities p(j|i)
      let sumExp = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const dist = squaredEuclidean(vectors[i], vectors[j]);
        sumExp += Math.exp(-dist / twoSigmaSq);
      }

      if (sumExp === 0) sumExp = 1e-10;

      // Compute entropy
      let entropy = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const dist = squaredEuclidean(vectors[i], vectors[j]);
        const pji = Math.exp(-dist / twoSigmaSq) / sumExp;
        if (pji > 1e-10) {
          entropy -= pji * Math.log(pji);
        }
      }

      if (Math.abs(entropy - targetEntropy) < 1e-5) break;

      if (entropy > targetEntropy) {
        sigmaMax = sigma;
      } else {
        sigmaMin = sigma;
      }
    }

    // Set final conditional probabilities
    const twoSigmaSq = 2 * sigma * sigma;
    let sumExp = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const dist = squaredEuclidean(vectors[i], vectors[j]);
      sumExp += Math.exp(-dist / twoSigmaSq);
    }
    if (sumExp === 0) sumExp = 1e-10;

    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const dist = squaredEuclidean(vectors[i], vectors[j]);
      P[i][j] = Math.exp(-dist / twoSigmaSq) / sumExp;
    }
  }

  // Symmetrize: P_ij = (P_i|j + P_j|i) / (2n)
  const symP: number[][] = [];
  for (let i = 0; i < n; i++) {
    symP.push(new Array(n).fill(0));
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const val = (P[i][j] + P[j][i]) / (2 * n);
      symP[i][j] = Math.max(val, 1e-12);
      symP[j][i] = Math.max(val, 1e-12);
    }
  }

  return symP;
}

export function tsne(
  vectors: number[][],
  dims: number = 2,
  perplexity: number = 30,
  iterations: number = 300
): number[][] {
  const n = vectors.length;

  if (n === 0) return [];
  if (n === 1) return [[0, 0]];

  // Adjust perplexity if needed
  const effectivePerplexity = Math.min(perplexity, Math.max(1, (n - 1) / 3));

  // Compute pairwise affinities in high-dimensional space
  const P = computePairwiseAffinities(vectors, effectivePerplexity);

  // Initialize low-dimensional embeddings randomly
  const Y: number[][] = [];
  for (let i = 0; i < n; i++) {
    const point: number[] = [];
    for (let d = 0; d < dims; d++) {
      point.push((Math.random() - 0.5) * 0.01);
    }
    Y.push(point);
  }

  // Gradient descent
  const learningRate = 200;
  const momentum = 0.8;

  // Velocity for momentum
  const velocity: number[][] = [];
  for (let i = 0; i < n; i++) {
    velocity.push(new Array(dims).fill(0));
  }

  for (let iter = 0; iter < iterations; iter++) {
    // Compute Q (low-dimensional affinities) using Student t-distribution
    const qNumerator: number[][] = [];
    for (let i = 0; i < n; i++) {
      qNumerator.push(new Array(n).fill(0));
    }

    let qSum = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dist = squaredEuclidean(Y[i], Y[j]);
        const val = 1 / (1 + dist);
        qNumerator[i][j] = val;
        qNumerator[j][i] = val;
        qSum += 2 * val;
      }
    }

    if (qSum === 0) qSum = 1e-10;

    // Compute gradients
    const gradients: number[][] = [];
    for (let i = 0; i < n; i++) {
      gradients.push(new Array(dims).fill(0));
    }

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const qij = qNumerator[i][j] / qSum;
        const pij = P[i][j];
        const mult = 4 * (pij - qij) * qNumerator[i][j];

        for (let d = 0; d < dims; d++) {
          gradients[i][d] += mult * (Y[i][d] - Y[j][d]);
        }
      }
    }

    // Update positions with momentum
    for (let i = 0; i < n; i++) {
      for (let d = 0; d < dims; d++) {
        velocity[i][d] = momentum * velocity[i][d] - learningRate * gradients[i][d];
        Y[i][d] += velocity[i][d];
      }
    }

    // Re-center
    for (let d = 0; d < dims; d++) {
      let mean = 0;
      for (let i = 0; i < n; i++) {
        mean += Y[i][d];
      }
      mean /= n;
      for (let i = 0; i < n; i++) {
        Y[i][d] -= mean;
      }
    }
  }

  return Y;
}
