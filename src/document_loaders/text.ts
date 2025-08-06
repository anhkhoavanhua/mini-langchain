/**
 * Text document loader
 */

import { readFile } from 'fs/promises';
import { BaseFileLoader } from './base';
import { Document } from '../core/types';

/**
 * Load text files
 */
export class TextLoader extends BaseFileLoader {
  private encoding: BufferEncoding;

  constructor(filePath: string, encoding: BufferEncoding = 'utf-8') {
    super(filePath);
    this.encoding = encoding;
  }

  async load(): Promise<Document[]> {
    try {
      const text = await readFile(this.filePath, this.encoding);
      
      const metadata = {
        source: this.filePath,
        encoding: this.encoding
      };

      return [{
        pageContent: text,
        metadata
      }];
    } catch (error) {
      throw new Error(`Failed to load file ${this.filePath}: ${error}`);
    }
  }
}