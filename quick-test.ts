/**
 * Quick test for vector embeddings
 */

import { FakeEmbeddings, MemoryVectorStore } from './src/index';

async function quickTest() {
  console.log('\n🚀 Quick Vector Embeddings Test\n');
  
  // Create embeddings and vector store
  const embeddings = new FakeEmbeddings(384);
  
  // Create vector store from texts
  const vectorStore = await MemoryVectorStore.fromTexts(
    [
      "JavaScript is great for web development",
      "Python excels at data science and AI",
      "TypeScript adds type safety to JavaScript",
      "Machine learning transforms data into insights",
      "React builds interactive user interfaces"
    ],
    [
      { id: 1, category: "web" },
      { id: 2, category: "ai" },
      { id: 3, category: "web" },
      { id: 4, category: "ai" },
      { id: 5, category: "web" }
    ],
    embeddings
  );

  // Search for similar documents
  console.log('📝 Documents in store:', vectorStore.getDocumentCount());
  
  console.log('\n🔍 Searching for: "artificial intelligence and data"');
  const results = await vectorStore.similaritySearchWithScore("artificial intelligence and data", 3);
  
  console.log('\n📊 Top 3 Results:');
  results.forEach(([doc, score], i) => {
    console.log(`${i + 1}. [Score: ${score.toFixed(4)}] ${doc.pageContent}`);
    console.log(`   Metadata:`, doc.metadata);
  });

  // Filter by category
  console.log('\n🏷️  Filtered search (category="web"):');
  const webResults = await vectorStore.similaritySearch("programming", 2, { category: "web" });
  webResults.forEach((doc, i) => {
    console.log(`${i + 1}. ${doc.pageContent}`);
  });
}

quickTest().catch(console.error);