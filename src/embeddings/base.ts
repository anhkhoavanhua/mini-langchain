/**
 * Base embeddings interface
 */

export interface Embeddings {
  /**
   * Embed a single query
   */
  embedQuery(text: string): Promise<number[]>;

  /**
   * Embed multiple documents
   */
  embedDocuments(texts: string[]): Promise<number[][]>;
}

/**
 * Base embeddings class
 */
export abstract class BaseEmbeddings implements Embeddings {
  /**
   * Embed a single query
   */
  abstract embedQuery(text: string): Promise<number[]>;

  /**
   * Embed multiple documents
   */
  abstract embedDocuments(texts: string[]): Promise<number[][]>;

  /**
   * Batch texts for embedding
   */
  protected batchTexts(texts: string[], batchSize: number): string[][] {
    const batches: string[][] = [];
    for (let i = 0; i < texts.length; i += batchSize) {
      batches.push(texts.slice(i, i + batchSize));
    }
    return batches;
  }
}