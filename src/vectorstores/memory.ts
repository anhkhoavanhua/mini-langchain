/**
 * In-memory vector store implementation
 */

import { v4 as uuidv4 } from 'uuid';
import { VectorStore, Embeddings, Vector } from './base';
import { Document } from '../core/types';

/**
 * Simple in-memory vector store
 */
export class MemoryVectorStore extends VectorStore {
  private vectors: Map<string, Vector> = new Map();
  private documents: Map<string, Document> = new Map();

  constructor(embeddings: Embeddings) {
    super(embeddings);
  }

  /**
   * Add documents to the vector store
   */
  async addDocuments(documents: Document[]): Promise<string[]> {
    const texts = documents.map(doc => doc.pageContent);
    const embeddings = await this.embeddings.embedDocuments(texts);
    return this.addVectors(embeddings, documents);
  }

  /**
   * Add vectors directly
   */
  async addVectors(vectors: number[][], documents: Document[]): Promise<string[]> {
    const ids: string[] = [];

    for (let i = 0; i < vectors.length; i++) {
      const id = uuidv4();
      const vector: Vector = {
        id,
        values: vectors[i],
        metadata: documents[i].metadata
      };

      this.vectors.set(id, vector);
      this.documents.set(id, documents[i]);
      ids.push(id);
    }

    return ids;
  }

  /**
   * Similarity search
   */
  async similaritySearch(
    query: string,
    k = 4,
    filter?: Record<string, any>
  ): Promise<Document[]> {
    const results = await this.similaritySearchWithScore(query, k, filter);
    return results.map(([doc]) => doc);
  }

  /**
   * Similarity search with score
   */
  async similaritySearchWithScore(
    query: string,
    k = 4,
    filter?: Record<string, any>
  ): Promise<[Document, number][]> {
    const queryEmbedding = await this.embeddings.embedQuery(query);
    return this.similaritySearchVectorWithScore(queryEmbedding, k, filter);
  }

  /**
   * Similarity search by vector
   */
  async similaritySearchVectorWithScore(
    query: number[],
    k: number,
    filter?: Record<string, any>
  ): Promise<[Document, number][]> {
    const scores: Array<[string, number]> = [];

    // Calculate similarity scores
    for (const [id, vector] of this.vectors.entries()) {
      const doc = this.documents.get(id)!;
      
      // Apply filter if provided
      if (filter && !this.matchesFilter(doc.metadata || {}, filter)) {
        continue;
      }

      const similarity = this.cosineSimilarity(query, vector.values);
      scores.push([id, similarity]);
    }

    // Sort by similarity (descending)
    scores.sort((a, b) => b[1] - a[1]);

    // Return top k results
    return scores.slice(0, k).map(([id, score]) => {
      const doc = this.documents.get(id)!;
      return [doc, score];
    });
  }

  /**
   * Delete documents
   */
  async delete(params?: { ids?: string[]; filter?: Record<string, any> }): Promise<void> {
    if (!params) {
      // Clear all
      this.vectors.clear();
      this.documents.clear();
      return;
    }

    const { ids, filter } = params;

    if (ids) {
      // Delete by IDs
      for (const id of ids) {
        this.vectors.delete(id);
        this.documents.delete(id);
      }
    }

    if (filter) {
      // Delete by filter
      const toDelete: string[] = [];
      for (const [id, doc] of this.documents.entries()) {
        if (this.matchesFilter(doc.metadata || {}, filter)) {
          toDelete.push(id);
        }
      }
      
      for (const id of toDelete) {
        this.vectors.delete(id);
        this.documents.delete(id);
      }
    }
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  private cosineSimilarity(a: number[], b: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (normA * normB);
  }

  /**
   * Check if metadata matches filter
   */
  private matchesFilter(metadata: Record<string, any>, filter: Record<string, any>): boolean {
    for (const [key, value] of Object.entries(filter)) {
      if (metadata[key] !== value) {
        return false;
      }
    }
    return true;
  }

  /**
   * Create from texts
   */
  static async fromTexts(
    texts: string[],
    metadatas: Record<string, any>[] | Record<string, any>,
    embeddings: Embeddings
  ): Promise<MemoryVectorStore> {
    const docs: Document[] = [];
    
    for (let i = 0; i < texts.length; i++) {
      const metadata = Array.isArray(metadatas) ? metadatas[i] : metadatas;
      docs.push({
        pageContent: texts[i],
        metadata: metadata || {}
      });
    }

    return MemoryVectorStore.fromDocuments(docs, embeddings);
  }

  /**
   * Create from documents
   */
  static async fromDocuments(
    docs: Document[],
    embeddings: Embeddings
  ): Promise<MemoryVectorStore> {
    const store = new MemoryVectorStore(embeddings);
    await store.addDocuments(docs);
    return store;
  }

  /**
   * Get all documents
   */
  getAllDocuments(): Document[] {
    return Array.from(this.documents.values());
  }

  /**
   * Get document count
   */
  getDocumentCount(): number {
    return this.documents.size;
  }
}