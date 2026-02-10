# NeuralSearch

![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=flat-square&logo=tailwind-css)
![Hugging Face](https://img.shields.io/badge/Hugging%20Face-API-FFD21E?style=flat-square&logo=huggingface)

AI-Powered Semantic Search with Clustering and Visual Analytics. Built with Next.js 14 App Router, featuring real-time document clustering, t-SNE visualization, and intelligent auto-tagging.

## Architecture

```
┌─────────────┐
│  Document   │
│   Upload    │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────┐
│  Hugging Face Inference API     │
│  sentence-transformers/         │
│  all-MiniLM-L6-v2               │
└──────┬──────────────────────────┘
       │ (384-dim embedding)
       ▼
┌─────────────────────────────────┐
│     Vector Store                │
│  (Cosine Similarity Search)     │
└──────┬──────────────────────────┘
       │
       ├──────────────┬─────────────────┐
       ▼              ▼                 ▼
┌─────────────┐ ┌──────────┐   ┌──────────────┐
│   Search    │ │ k-means  │   │  Auto-Tag    │
│   Results   │ │Clustering│   │ (Zero-Shot)  │
└─────────────┘ └────┬─────┘   └──────────────┘
                     │
                     ▼
              ┌──────────────┐
              │  t-SNE 2D    │
              │Visualization │
              └──────────────┘
```

## Features

### Core Capabilities
- **Semantic Search**: Context-aware search using sentence transformer embeddings, not just keyword matching
- **Auto-Clustering**: Documents automatically grouped by topic using k-means algorithm on embeddings
- **Visual Cluster Map**: Interactive 2D scatter plot showing document clusters using t-SNE dimensionality reduction
- **Faceted Search**: Filter results by cluster, similarity threshold, tags, and date ranges
- **Auto-Tagging**: Documents receive AI-generated topic tags via zero-shot classification
- **Search Analytics**: Track popular queries and search patterns in localStorage
- **Bulk Import**: Paste JSON or CSV data to add multiple documents at once

### Technical Highlights
- Client-side t-SNE implementation for real-time visualization
- In-memory vector store with cosine similarity search (persists across hot-reloads via `globalThis`)
- Server-side embedding generation with Hugging Face Inference API
- Safe embedding type handling — normalizes both `number[]` and `number[][]` responses from HF API
- Bulk import with retry logic and exponential backoff for rate-limit resilience
- Robust JSON parsing that handles control characters from copy-paste
- Responsive 3-column layout with collapsible panels
- Dark mode UI with Tailwind CSS

## AI Models

| Model | Purpose | Dimensions |
|-------|---------|------------|
| [sentence-transformers/all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) | Document & query embeddings | 384 |
| [facebook/bart-large-mnli](https://huggingface.co/facebook/bart-large-mnli) | Zero-shot topic classification | N/A |

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 3.4
- **AI/ML**: Hugging Face Inference API
- **Clustering**: Custom k-means implementation
- **Dimensionality Reduction**: Custom t-SNE implementation
- **State Management**: React hooks (useState, useCallback, useEffect)

## Prerequisites

- Node.js 18+ and npm
- Hugging Face API token (free tier available)

## Setup

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd neuralsearch
npm install
```

### 2. Configure Environment

Create a `.env.local` file in the root directory:

```bash
HUGGINGFACE_API_TOKEN=hf_your_token_here
```

To get a free Hugging Face API token:
1. Sign up at [huggingface.co](https://huggingface.co)
2. Go to Settings > Access Tokens
3. Create a new token with read permissions

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production

```bash
npm run build
npm start
```

## Project Structure

```
neuralsearch/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── cluster/route.ts      # k-means clustering endpoint
│   │   │   ├── documents/route.ts    # CRUD operations for documents
│   │   │   ├── embed/route.ts        # Embedding generation
│   │   │   ├── search/route.ts       # Semantic search endpoint
│   │   │   └── tag/route.ts          # Zero-shot classification
│   │   ├── layout.tsx                # Root layout with metadata
│   │   └── page.tsx                  # Main application page
│   ├── components/
│   │   ├── AnalyticsPanel.tsx        # Search analytics dashboard
│   │   ├── BulkImport.tsx            # CSV/JSON bulk import UI
│   │   ├── ClusterMap.tsx            # t-SNE scatter plot visualization
│   │   ├── DocumentDetail.tsx        # Document detail sidebar
│   │   ├── FacetedFilters.tsx        # Multi-facet filter controls
│   │   └── SearchInterface.tsx       # Search bar and results
│   └── lib/
│       ├── clustering.ts             # k-means algorithm
│       ├── tsne.ts                   # t-SNE implementation
│       ├── types.ts                  # TypeScript interfaces
│       └── vectorstore.ts            # In-memory vector database
├── .env.local                        # Environment variables (create this)
├── package.json                      # Dependencies
├── tailwind.config.ts                # Tailwind configuration
└── tsconfig.json                     # TypeScript configuration
```

## How It Works

### 1. Document Ingestion
When you add a document:
1. The text is sent to `/api/embed` which calls Hugging Face's sentence-transformers model
2. Returns a 384-dimensional embedding vector representing the semantic meaning
3. Document + embedding stored in the in-memory vector store

### 2. Semantic Search
When you search:
1. Query text is converted to an embedding using the same model
2. Cosine similarity computed between query embedding and all document embeddings
3. Top-K most similar documents returned, ranked by similarity score
4. Optional filters applied (cluster, threshold, tags, dates)

### 3. Clustering
When you click "Re-cluster":
1. k-means algorithm groups documents based on embedding similarity
2. Number of clusters automatically determined using `sqrt(n/2)` heuristic
3. Each cluster assigned a label based on most common words in its documents
4. Cluster IDs attached to documents for filtering

### 4. Visualization
For the cluster map:
1. High-dimensional embeddings (384-D) reduced to 2D using t-SNE
2. Preserves local structure: similar documents stay close together
3. Interactive scatter plot shows clusters with color coding
4. Click any point to view document details

### 5. Auto-Tagging
Documents automatically tagged:
1. Text sent to `/api/tag` using BART zero-shot classifier
2. Classified against predefined categories (technology, science, business, etc.)
3. Top scoring tags added to document metadata
4. Tags available as faceted filters

## Usage Examples

### Bulk Import JSON

```json
[
  {
    "title": "Machine Learning Basics",
    "content": "Machine learning is a subset of artificial intelligence..."
  },
  {
    "title": "Climate Change Impact",
    "content": "Rising global temperatures are affecting ecosystems..."
  }
]
```

### Bulk Import CSV

```csv
title,content
Machine Learning Basics,"Machine learning is a subset of artificial intelligence..."
Climate Change Impact,"Rising global temperatures are affecting ecosystems..."
```

### Search Tips

- Use natural language queries: "articles about climate change"
- Adjust similarity threshold to filter low-relevance results
- Select specific clusters to search within topic groups
- Use date filters to find recent documents

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/embed` | POST | Generate embeddings for text or batch of texts |
| `/api/search` | POST | Semantic search with optional filters |
| `/api/documents` | GET | Retrieve all documents |
| `/api/documents` | POST | Add new document |
| `/api/documents` | DELETE | Remove document by ID |
| `/api/cluster` | POST | Run k-means clustering on all documents |
| `/api/tag` | POST | Generate topic tags using zero-shot classification |

## Performance Considerations

- **In-Memory Storage**: All documents and embeddings stored in memory. For production use, consider a persistent vector database like Pinecone, Weaviate, or Qdrant.
- **Batch Processing**: Embedding generation is sequential with 300ms delays between requests. Includes automatic retry with exponential backoff on rate limits (429 responses).
- **t-SNE Computation**: Runs client-side with ~300 iterations. May be slow with 500+ documents.
- **Clustering**: O(n*k*i) complexity. Auto-scales cluster count with document volume.

## Limitations

- Documents persist across dev hot-reloads but reset on full server restart (no disk persistence)
- Single-user application (no authentication)
- API rate limits apply (Hugging Face free tier)
- Maximum recommended: ~1000 documents for optimal performance

## Future Enhancements

- [ ] Persistent storage (PostgreSQL + pgvector)
- [ ] Image search using CLIP embeddings
- [ ] Multi-language support
- [ ] Document upload from files (PDF, DOCX, TXT)
- [ ] Advanced analytics dashboard
- [ ] Export search results and clusters
- [ ] Custom embedding model support
- [ ] Real-time collaborative search

## Troubleshooting

### "API token not found" error
Ensure `.env.local` exists with valid `HUGGINGFACE_API_TOKEN`

### Search returns no results
1. Check if documents have been imported
2. Verify embeddings were generated (check browser console)
3. Lower similarity threshold in filters

### Cluster map not displaying
1. Click "Re-cluster" button to generate clusters
2. Ensure multiple documents exist (minimum 2 required)
3. Check browser console for errors

### Slow performance
1. Reduce number of documents
2. Lower t-SNE iterations (edit `src/lib/tsne.ts`)
3. Increase similarity threshold to return fewer results

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

MIT License - feel free to use this project for learning or commercial purposes.

## Acknowledgments

- Hugging Face for the Inference API and open-source models
- Next.js team for the excellent framework
- Tailwind CSS for utility-first styling
- Sentence Transformers project for semantic embeddings

---

**Built with Claude Code** | [Report Issues](https://github.com/yourusername/neuralsearch/issues)
