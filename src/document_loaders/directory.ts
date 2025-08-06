/**
 * Directory document loader
 */

import { readdir } from 'fs/promises';
import { join } from 'path';
import { BaseDocumentLoader } from './base';
import { Document } from '../core/types';
import { TextLoader } from './text';

/**
 * Load all documents from a directory
 */
export class DirectoryLoader extends BaseDocumentLoader {
  private directoryPath: string;
  private glob: string;
  private loader: (filePath: string) => BaseDocumentLoader;
  private recursive: boolean;
  private silent: boolean;

  constructor(
    directoryPath: string,
    options: {
      glob?: string;
      loader?: (filePath: string) => BaseDocumentLoader;
      recursive?: boolean;
      silent?: boolean;
    } = {}
  ) {
    super();
    this.directoryPath = directoryPath;
    this.glob = options.glob || '**/*';
    this.loader = options.loader || ((path) => new TextLoader(path));
    this.recursive = options.recursive ?? true;
    this.silent = options.silent ?? false;
  }

  async load(): Promise<Document[]> {
    const documents: Document[] = [];
    
    try {
      const files = await this.getFiles(this.directoryPath);
      
      for (const file of files) {
        if (this.matchesGlob(file)) {
          try {
            const loader = this.loader(file);
            const docs = await loader.load();
            documents.push(...docs);
          } catch (error) {
            if (!this.silent) {
              console.warn(`Failed to load ${file}: ${error}`);
            }
          }
        }
      }
      
      return documents;
    } catch (error) {
      throw new Error(`Failed to load directory ${this.directoryPath}: ${error}`);
    }
  }

  private async getFiles(dir: string): Promise<string[]> {
    const files: string[] = [];
    const entries = await readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      
      if (entry.isDirectory() && this.recursive) {
        const subFiles = await this.getFiles(fullPath);
        files.push(...subFiles);
      } else if (entry.isFile()) {
        files.push(fullPath);
      }
    }

    return files;
  }

  private matchesGlob(filePath: string): boolean {
    // Simple glob matching (can be enhanced)
    if (this.glob === '**/*') return true;
    
    // Match by extension
    if (this.glob.startsWith('*.')) {
      const ext = this.glob.substring(1);
      return filePath.endsWith(ext);
    }
    
    // Match by pattern
    if (this.glob.includes('*')) {
      const pattern = this.glob
        .replace(/\./g, '\\.')
        .replace(/\*/g, '.*');
      const regex = new RegExp(pattern);
      return regex.test(filePath);
    }
    
    return filePath.includes(this.glob);
  }
}

/**
 * Create loader based on file extension
 */
export function createLoader(filePath: string): BaseDocumentLoader {
  const ext = filePath.split('.').pop()?.toLowerCase();
  
  switch (ext) {
    case 'txt':
    case 'text':
    case 'md':
    case 'markdown':
      return new TextLoader(filePath);
    default:
      return new TextLoader(filePath);
  }
}