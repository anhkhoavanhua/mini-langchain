/**
 * Base document loader interface
 */

import { Document } from '../core/types';

/**
 * Base document loader
 */
export abstract class BaseDocumentLoader {
  /**
   * Load documents
   */
  abstract load(): Promise<Document[]>;

  /**
   * Load and split documents
   */
  async loadAndSplit(textSplitter?: any): Promise<Document[]> {
    const docs = await this.load();
    
    if (!textSplitter) {
      return docs;
    }
    
    return textSplitter.splitDocuments(docs);
  }
}

/**
 * Base file loader
 */
export abstract class BaseFileLoader extends BaseDocumentLoader {
  protected filePath: string;

  constructor(filePath: string) {
    super();
    this.filePath = filePath;
  }
}

/**
 * Blob interface for file data
 */
export interface Blob {
  data: Buffer | string;
  mimetype?: string;
  path?: string;
}

/**
 * Document loader from blob
 */
export abstract class BaseBlobParser {
  /**
   * Parse blob into documents
   */
  abstract parse(blob: Blob): Promise<Document[]>;
}