import { BaseTool } from './base';

/**
 * Mock search tool for demonstration
 */
export class SearchTool extends BaseTool {
  name = 'search';
  description = 'Search for information on the internet. Input should be a search query.';
  
  // Mock search data
  private mockData: Record<string, string> = {
    'capital of france': 'Paris is the capital and largest city of France.',
    'python programming': 'Python is a high-level, interpreted programming language known for its simplicity.',
    'machine learning': 'Machine learning is a subset of artificial intelligence that enables systems to learn from data.',
    'typescript benefits': 'TypeScript adds static typing to JavaScript, improving code quality and developer productivity.',
    'langchain': 'LangChain is a framework for developing applications powered by language models.',
    'weather today': 'I cannot provide real-time weather data. This is a mock response.',
    'latest news': 'I cannot provide real-time news. This is a mock response.'
  };

  async execute(input: string): Promise<string> {
    const query = input.toLowerCase().trim();
    
    // Check for exact matches first
    if (this.mockData[query]) {
      return this.mockData[query];
    }
    
    // Check for partial matches
    for (const [key, value] of Object.entries(this.mockData)) {
      if (query.includes(key) || key.includes(query)) {
        return value;
      }
    }
    
    // Default response
    return `No specific information found for "${input}". This is a mock search tool for demonstration purposes.`;
  }
}