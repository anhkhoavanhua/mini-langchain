/**
 * Base vector store interface and implementations
 */

import { Document } from '../core/types';

/**
 * Vector store search type
 */
export enum VectorStoreSearchType {
  SIMILARITY = 'similarity',
  MMR = 'mmr', // Maximal Marginal Relevance
}

/**
 * Search parameters for vector stores
 */
export interface VectorStoreSearchParams {
  k?: number; // Number of results to return
  filter?: Record<string, any>; // Metadata filter
  fetchK?: number; // Number of docs to fetch for MMR
  lambda?: number; // MMR lambda parameter
}

/**
 * Vector with metadata
 */
export interface Vector {
  id: string;
  values: number[];
  metadata?: Record<string, any>;
}

/**
 * Embeddings interface
 */
export interface Embeddings {
  /**
   * Embed a single text
   */
  embedQuery(text: string): Promise<number[]>;
  
  /**
   * Embed multiple texts
   */
  embedDocuments(texts: string[]): Promise<number[][]>;
}

/**
 * Base vector store interface
 */
export abstract class VectorStore {
  protected embeddings: Embeddings;

  constructor(embeddings: Embeddings) {
    this.embeddings = embeddings;
  }

  /**
   * Add documents to the vector store
   */
  abstract addDocuments(documents: Document[]): Promise<string[]>;

  /**
   * Add vectors directly
   */
  abstract addVectors(vectors: number[][], documents: Document[]): Promise<string[]>;

  /**
   * Similarity search
   */
  abstract similaritySearch(
    query: string,
    k?: number,
    filter?: Record<string, any>
  ): Promise<Document[]>;

  /**
   * Similarity search with score
   */
  abstract similaritySearchWithScore(
    query: string,
    k?: number,
    filter?: Record<string, any>
  ): Promise<[Document, number][]>;

  /**
   * Similarity search by vector
   */
  abstract similaritySearchVectorWithScore(
    query: number[],
    k: number,
    filter?: Record<string, any>
  ): Promise<[Document, number][]>;

  /**
   * Delete documents
   */
  abstract delete(params?: { ids?: string[]; filter?: Record<string, any> }): Promise<void>;

  /**
   * Create index if needed (optional)
   */
  ensureIndex?(): Promise<void>;

  /**
   * Max marginal relevance search
   */
  async maxMarginalRelevanceSearch(
    query: string,
    options: {
      k?: number;
      fetchK?: number;
      lambda?: number;
      filter?: Record<string, any>;
    } = {}
  ): Promise<Document[]> {
    const { k = 4, fetchK = 20, lambda = 0.5, filter } = options;

    // Embed query
    const queryEmbedding = await this.embeddings.embedQuery(query);

    // Fetch more candidates
    const candidates = await this.similaritySearchVectorWithScore(
      queryEmbedding,
      fetchK,
      filter
    );

    // MMR algorithm
    const selected: Set<number> = new Set();
    const selectedDocs: Document[] = [];

    while (selectedDocs.length < k && selected.size < candidates.length) {
      let bestScore = -Infinity;
      let bestIdx = -1;

      for (let i = 0; i < candidates.length; i++) {
        if (selected.has(i)) continue;

        const [doc, simScore] = candidates[i];
        
        // Calculate diversity score
        let diversityScore = Infinity;
        for (const selectedIdx of selected) {
          const [selectedDoc] = candidates[selectedIdx];
          const diversity = this.calculateDiversity(doc, selectedDoc);
          diversityScore = Math.min(diversityScore, diversity);
        }

        // MMR score
        const mmrScore = lambda * simScore - (1 - lambda) * (1 - diversityScore);
        
        if (mmrScore > bestScore) {
          bestScore = mmrScore;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        selected.add(bestIdx);
        selectedDocs.push(candidates[bestIdx][0]);
      } else {
        break;
      }
    }

    return selectedDocs;
  }

  /**
   * Calculate diversity between two documents
   */
  protected calculateDiversity(doc1: Document, doc2: Document): number {
    // Simple text-based diversity (can be overridden)
    const text1 = doc1.pageContent.toLowerCase();
    const text2 = doc2.pageContent.toLowerCase();
    
    const words1 = new Set(text1.split(/\s+/));
    const words2 = new Set(text2.split(/\s+/));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return intersection.size / union.size;
  }

  /**
   * Create vector store from texts
   */
  static async fromTexts(
    texts: string[],
    metadatas: Record<string, any>[] | Record<string, any>,
    embeddings: Embeddings,
    dbConfig?: Record<string, any>
  ): Promise<VectorStore> {
    throw new Error('fromTexts must be implemented by subclass');
  }

  /**
   * Create vector store from documents
   */
  static async fromDocuments(
    docs: Document[],
    embeddings: Embeddings,
    dbConfig?: Record<string, any>
  ): Promise<VectorStore> {
    throw new Error('fromDocuments must be implemented by subclass');
  }
}