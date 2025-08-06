/**
 * RAG (Retrieval Augmented Generation) Example
 */

import { config } from 'dotenv';
import { 
  MemoryVectorStore,
  FakeEmbeddings,
  VectorStoreRetriever,
  RetrievalQAChain,
  ConversationalRetrievalChain,
  TextLoader,
  DirectoryLoader,
  RecursiveCharacterTextSplitter,
  CharacterTextSplitter,
  TokenTextSplitter,
  Gemini,
  Document
} from '../src';

// Load environment variables
config();

/**
 * Example 1: Basic RAG with in-memory vector store
 */
async function basicRAGExample() {
  console.log('=== Basic RAG Example ===\n');

  // Create embeddings (using fake embeddings for demo)
  const embeddings = new FakeEmbeddings();

  // Create documents
  const docs: Document[] = [
    {
      pageContent: 'The capital of France is Paris. Paris is known for the Eiffel Tower.',
      metadata: { source: 'facts.txt', topic: 'geography' }
    },
    {
      pageContent: 'Python is a popular programming language. It was created by Guido van Rossum.',
      metadata: { source: 'tech.txt', topic: 'programming' }
    },
    {
      pageContent: 'Machine learning is a subset of artificial intelligence. It enables systems to learn from data.',
      metadata: { source: 'ai.txt', topic: 'technology' }
    },
    {
      pageContent: 'The Great Wall of China is one of the Seven Wonders of the World. It stretches over 13,000 miles.',
      metadata: { source: 'wonders.txt', topic: 'history' }
    }
  ];

  // Create vector store and add documents
  const vectorStore = await MemoryVectorStore.fromDocuments(docs, embeddings);
  console.log(`Added ${docs.length} documents to vector store\n`);

  // Create retriever
  const retriever = new VectorStoreRetriever({
    vectorStore,
    k: 2 // Return top 2 results
  });

  // Create LLM
  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });

  // Create QA chain
  const qaChain = RetrievalQAChain.fromLLM(llm, retriever);

  // Ask questions
  const questions = [
    'What is the capital of France?',
    'Who created Python?',
    'What is machine learning?'
  ];

  for (const question of questions) {
    console.log(`Q: ${question}`);
    const result = await qaChain.call({ query: question });
    console.log(`A: ${result.answer}`);
    console.log(`Sources: ${result.source_documents.map((d: Document) => d.metadata.source).join(', ')}\n`);
  }
}

/**
 * Example 2: Document loading and splitting
 */
async function documentLoadingExample() {
  console.log('\n=== Document Loading & Splitting Example ===\n');

  // Create sample documents for demo
  const sampleDocs: Document[] = [
    {
      pageContent: `# Introduction to TypeScript

TypeScript is a strongly typed programming language that builds on JavaScript, giving you better tooling at any scale.

## Why TypeScript?

JavaScript is a dynamic language, which means types are checked at runtime. TypeScript adds static type definitions, allowing types to be checked at compile time. This helps catch errors early in the development process.

### Key Benefits

1. **Type Safety**: Catch errors at compile time rather than runtime
2. **Better IDE Support**: Improved autocomplete, refactoring, and navigation
3. **Enhanced Readability**: Types serve as inline documentation
4. **Easier Refactoring**: Changing code is safer with type checking

## Getting Started

To get started with TypeScript, you need to install it via npm:

\`\`\`bash
npm install -g typescript
\`\`\`

Then you can compile TypeScript files using the \`tsc\` command.`,
      metadata: { source: 'typescript-guide.md' }
    }
  ];

  // Test different text splitters
  console.log('1. Recursive Character Text Splitter:');
  const recursiveSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 200,
    chunkOverlap: 20
  });
  const recursiveChunks = await recursiveSplitter.splitDocuments(sampleDocs);
  console.log(`Created ${recursiveChunks.length} chunks`);
  console.log(`First chunk: "${recursiveChunks[0].pageContent.substring(0, 100)}..."\n`);

  console.log('2. Character Text Splitter:');
  const charSplitter = new CharacterTextSplitter({
    chunkSize: 200,
    chunkOverlap: 20,
    separator: '\n\n'
  });
  const charChunks = await charSplitter.splitDocuments(sampleDocs);
  console.log(`Created ${charChunks.length} chunks`);
  console.log(`First chunk: "${charChunks[0].pageContent.substring(0, 100)}..."\n`);

  console.log('3. Token Text Splitter:');
  const tokenSplitter = new TokenTextSplitter({
    chunkSize: 50,
    chunkOverlap: 10
  });
  const tokenChunks = await tokenSplitter.splitDocuments(sampleDocs);
  console.log(`Created ${tokenChunks.length} chunks`);
  console.log(`First chunk: "${tokenChunks[0].pageContent.substring(0, 100)}..."\n`);
}

/**
 * Example 3: Advanced RAG with MMR search
 */
async function advancedRAGExample() {
  console.log('\n=== Advanced RAG with MMR Search ===\n');

  const embeddings = new FakeEmbeddings();

  // Create diverse documents about programming languages
  const docs: Document[] = [
    {
      pageContent: 'Python is great for data science and machine learning. It has libraries like NumPy and Pandas.',
      metadata: { language: 'Python', use_case: 'data_science' }
    },
    {
      pageContent: 'Python is also excellent for web development with frameworks like Django and Flask.',
      metadata: { language: 'Python', use_case: 'web_dev' }
    },
    {
      pageContent: 'JavaScript is the language of the web. It runs in browsers and on servers with Node.js.',
      metadata: { language: 'JavaScript', use_case: 'web_dev' }
    },
    {
      pageContent: 'TypeScript adds static typing to JavaScript, making it better for large applications.',
      metadata: { language: 'TypeScript', use_case: 'enterprise' }
    },
    {
      pageContent: 'Go is great for building scalable backend services and has excellent concurrency support.',
      metadata: { language: 'Go', use_case: 'backend' }
    }
  ];

  const vectorStore = await MemoryVectorStore.fromDocuments(docs, embeddings);

  // Create retriever with MMR (Maximal Marginal Relevance)
  const mmrRetriever = new VectorStoreRetriever({
    vectorStore,
    k: 3,
    searchType: 'mmr',
    searchKwargs: {
      fetchK: 5,
      lambda: 0.5 // Balance between relevance and diversity
    }
  });

  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });

  const qaChain = RetrievalQAChain.fromLLM(llm, mmrRetriever);

  // Query about Python - should get diverse results
  console.log('Query: "Tell me about Python programming"');
  const result = await qaChain.call({ 
    query: 'Tell me about Python programming'
  });
  
  console.log(`\nAnswer: ${result.answer}\n`);
  console.log('Retrieved documents (with MMR for diversity):');
  result.source_documents.forEach((doc: Document, i: number) => {
    console.log(`${i + 1}. ${doc.metadata.use_case}: "${doc.pageContent}"`);
  });
}

/**
 * Example 4: Conversational RAG
 */
async function conversationalRAGExample() {
  console.log('\n\n=== Conversational RAG Example ===\n');

  const embeddings = new FakeEmbeddings();

  // Create a knowledge base about a fictional company
  const docs: Document[] = [
    {
      pageContent: 'TechCorp was founded in 2020 by Jane Smith and John Doe. The company specializes in AI solutions.',
      metadata: { topic: 'company_history' }
    },
    {
      pageContent: 'TechCorp has 150 employees across 3 offices: San Francisco (HQ), London, and Tokyo.',
      metadata: { topic: 'company_info' }
    },
    {
      pageContent: 'The main products are: AI Assistant Pro (launched 2021), DataAnalyzer (launched 2022), and CloudML Platform (launched 2023).',
      metadata: { topic: 'products' }
    },
    {
      pageContent: 'TechCorp raised $50M in Series B funding in 2023, led by VentureCapital Partners.',
      metadata: { topic: 'funding' }
    }
  ];

  const vectorStore = await MemoryVectorStore.fromDocuments(docs, embeddings);
  const retriever = new VectorStoreRetriever({ vectorStore, k: 2 });

  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });

  // Create conversational chain
  const conversationalChain = ConversationalRetrievalChain.fromLLM(llm, retriever);

  // Simulate a conversation
  const conversations = [
    { question: 'When was TechCorp founded?', history: '' },
    { question: 'Who founded it?', history: 'Human: When was TechCorp founded?\nAssistant: TechCorp was founded in 2020.' },
    { question: 'What products do they have?', history: 'Human: When was TechCorp founded?\nAssistant: TechCorp was founded in 2020.\nHuman: Who founded it?\nAssistant: TechCorp was founded by Jane Smith and John Doe.' }
  ];

  for (const conv of conversations) {
    console.log(`Human: ${conv.question}`);
    
    const result = await conversationalChain.call({
      question: conv.question,
      chat_history: conv.history
    });
    
    console.log(`Assistant: ${result.answer}`);
    if (result.standalone_question && conv.history) {
      console.log(`(Reformulated as: "${result.standalone_question}")`);
    }
    console.log();
  }
}

/**
 * Main function
 */
async function main() {
  try {
    await basicRAGExample();
    await documentLoadingExample();
    await advancedRAGExample();
    await conversationalRAGExample();
    
    console.log('\n✅ All RAG examples completed!');
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run examples
if (require.main === module) {
  main();
}