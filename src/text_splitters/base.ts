/**
 * Base text splitter interface
 */

import { Document } from '../core/types';

/**
 * Text splitter interface
 */
export interface TextSplitterParams {
  chunkSize: number;
  chunkOverlap: number;
  lengthFunction?: (text: string) => number;
  keepSeparator?: boolean;
  addStartIndex?: boolean;
}

/**
 * Base text splitter
 */
export abstract class BaseTextSplitter {
  protected chunkSize: number;
  protected chunkOverlap: number;
  protected lengthFunction: (text: string) => number;
  protected keepSeparator: boolean;
  protected addStartIndex: boolean;

  constructor(params: TextSplitterParams) {
    this.chunkSize = params.chunkSize;
    this.chunkOverlap = params.chunkOverlap;
    this.lengthFunction = params.lengthFunction || ((text) => text.length);
    this.keepSeparator = params.keepSeparator ?? false;
    this.addStartIndex = params.addStartIndex ?? false;

    if (this.chunkOverlap >= this.chunkSize) {
      throw new Error('Chunk overlap must be less than chunk size');
    }
  }

  /**
   * Split text into chunks
   */
  abstract splitText(text: string): Promise<string[]>;

  /**
   * Create documents from text chunks
   */
  async createDocuments(
    texts: string[],
    metadatas?: Record<string, any>[]
  ): Promise<Document[]> {
    const documents: Document[] = [];
    
    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      const metadata = metadatas ? metadatas[i] : {};
      
      const chunks = await this.splitText(text);
      
      for (let j = 0; j < chunks.length; j++) {
        const chunk = chunks[j];
        const doc: Document = {
          pageContent: chunk,
          metadata: {
            ...metadata,
            ...(this.addStartIndex && { start_index: this.getStartIndex(text, chunk, j) })
          }
        };
        documents.push(doc);
      }
    }
    
    return documents;
  }

  /**
   * Split documents
   */
  async splitDocuments(documents: Document[]): Promise<Document[]> {
    const texts = documents.map(doc => doc.pageContent);
    const metadatas = documents.map(doc => doc.metadata || {});
    return this.createDocuments(texts, metadatas);
  }

  /**
   * Merge splits that fit within chunk size
   */
  protected mergeSplits(splits: string[], separator: string): string[] {
    const mergedSplits: string[] = [];
    const currentSplits: string[] = [];
    let total = 0;

    for (const split of splits) {
      const splitLen = this.lengthFunction(split);
      
      if (total + splitLen + (currentSplits.length > 0 ? separator.length : 0) > this.chunkSize) {
        if (currentSplits.length > 0) {
          const merged = this.joinDocs(currentSplits, separator);
          if (merged.trim()) {
            mergedSplits.push(merged);
          }
        }
        
        currentSplits.length = 0;
        total = 0;
      }
      
      currentSplits.push(split);
      total += splitLen + (currentSplits.length > 1 ? separator.length : 0);
    }

    if (currentSplits.length > 0) {
      const merged = this.joinDocs(currentSplits, separator);
      if (merged.trim()) {
        mergedSplits.push(merged);
      }
    }

    return mergedSplits;
  }

  /**
   * Join documents with separator
   */
  protected joinDocs(docs: string[], separator: string): string {
    const text = docs.join(separator).trim();
    return text || '';
  }

  /**
   * Get start index of chunk in original text
   */
  private getStartIndex(text: string, chunk: string, chunkIndex: number): number {
    let index = 0;
    for (let i = 0; i < chunkIndex; i++) {
      index = text.indexOf(chunk, index) + chunk.length;
    }
    return text.indexOf(chunk, index);
  }
}