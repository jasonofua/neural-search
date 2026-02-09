import { NextResponse } from 'next/server';
import vectorStore from '@/lib/vectorstore';
import { assignClusters } from '@/lib/clustering';
import { tsne } from '@/lib/tsne';
import { Point2D } from '@/lib/types';

export async function POST() {
  try {
    const documents = vectorStore.getAllDocuments();

    if (documents.length === 0) {
      return NextResponse.json({
        clusters: [],
        points: [],
        message: 'No documents to cluster',
      });
    }

    const docsWithEmbeddings = documents.filter(
      (d) => d.embedding && d.embedding.length > 0
    );

    if (docsWithEmbeddings.length === 0) {
      return NextResponse.json({
        clusters: [],
        points: [],
        message: 'No documents with embeddings to cluster',
      });
    }

    // Run clustering
    const clusters = assignClusters(docsWithEmbeddings);

    // Build a map of document id to cluster id
    const docClusterMap: Record<string, number> = {};
    for (let c = 0; c < clusters.length; c++) {
      const cluster = clusters[c];
      for (let d = 0; d < cluster.documentIds.length; d++) {
        docClusterMap[cluster.documentIds[d]] = cluster.id;
      }
    }

    // Update documents with cluster assignments
    const allDocs = vectorStore.getAllDocuments();
    for (let i = 0; i < allDocs.length; i++) {
      const doc = allDocs[i];
      if (docClusterMap[doc.id] !== undefined) {
        vectorStore.updateDocument(doc.id, { clusterId: docClusterMap[doc.id] });
      }
    }

    // Run t-SNE for visualization
    const vectors = docsWithEmbeddings.map((d) => d.embedding as number[]);
    const tsneResult = tsne(vectors, 2, 30, 300);

    const points: Point2D[] = [];
    for (let i = 0; i < docsWithEmbeddings.length; i++) {
      const docId = docsWithEmbeddings[i].id;
      points.push({
        x: tsneResult[i] ? tsneResult[i][0] : 0,
        y: tsneResult[i] ? tsneResult[i][1] : 0,
        documentId: docId,
        clusterId: docClusterMap[docId] ?? 0,
      });
    }

    // Strip centroids to save bandwidth (they are high-dimensional)
    const cleanClusters = clusters.map((c) => ({
      ...c,
      centroid: [],
    }));

    return NextResponse.json({
      clusters: cleanClusters,
      points,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
