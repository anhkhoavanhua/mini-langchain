/**
 * Test script for vector embeddings functionality
 */

import { FakeEmbeddings, MemoryVectorStore, Document } from './src/index';

async function testEmbeddings() {
  console.log('🧪 Testing Vector Embeddings Functionality\n');
  console.log('=' .repeat(50));

  // 1. Test embeddings creation
  console.log('\n1️⃣  Creating FakeEmbeddings with 384 dimensions...');
  const embeddings = new FakeEmbeddings(384);
  console.log('✅ Embeddings created');

  // 2. Test single text embedding
  console.log('\n2️⃣  Testing single text embedding...');
  const singleText = "This is a test document about AI and machine learning";
  const singleEmbedding = await embeddings.embedQuery(singleText);
  console.log(`✅ Embedded text into vector with ${singleEmbedding.length} dimensions`);
  console.log(`   First 5 values: [${singleEmbedding.slice(0, 5).map(v => v.toFixed(4)).join(', ')}...]`);

  // 3. Test multiple text embeddings
  console.log('\n3️⃣  Testing batch text embedding...');
  const texts = [
    "Machine learning is a subset of artificial intelligence",
    "Deep learning uses neural networks with multiple layers",
    "Natural language processing helps computers understand human language",
    "Computer vision enables machines to interpret visual information"
  ];
  const multipleEmbeddings = await embeddings.embedDocuments(texts);
  console.log(`✅ Embedded ${multipleEmbeddings.length} texts`);
  multipleEmbeddings.forEach((emb, i) => {
    console.log(`   Text ${i + 1}: ${emb.length} dimensions`);
  });

  // 4. Create vector store
  console.log('\n4️⃣  Creating MemoryVectorStore...');
  const documents: Document[] = [
    { pageContent: "TypeScript is a typed superset of JavaScript", metadata: { topic: "programming", language: "typescript" } },
    { pageContent: "Python is popular for machine learning and data science", metadata: { topic: "programming", language: "python" } },
    { pageContent: "LangChain helps build applications with LLMs", metadata: { topic: "ai", framework: "langchain" } },
    { pageContent: "Vector databases store embeddings for similarity search", metadata: { topic: "ai", technology: "vectors" } },
    { pageContent: "React is a JavaScript library for building user interfaces", metadata: { topic: "programming", framework: "react" } },
    { pageContent: "Neural networks are inspired by the human brain", metadata: { topic: "ai", concept: "neural-networks" } }
  ];

  const vectorStore = new MemoryVectorStore(embeddings);
  const ids = await vectorStore.addDocuments(documents);
  console.log(`✅ Added ${ids.length} documents to vector store`);
  console.log(`   Document IDs: ${ids.slice(0, 3).join(', ')}...`);

  // 5. Test similarity search
  console.log('\n5️⃣  Testing similarity search...');
  const query = "What programming language is good for AI?";
  console.log(`   Query: "${query}"`);
  const results = await vectorStore.similaritySearch(query, 3);
  console.log(`✅ Found ${results.length} similar documents:`);
  results.forEach((doc, i) => {
    console.log(`   ${i + 1}. "${doc.pageContent.substring(0, 50)}..."`);
    console.log(`      Metadata: ${JSON.stringify(doc.metadata)}`);
  });

  // 6. Test similarity search with scores
  console.log('\n6️⃣  Testing similarity search with scores...');
  const resultsWithScores = await vectorStore.similaritySearchWithScore(query, 3);
  console.log('✅ Results with similarity scores:');
  resultsWithScores.forEach(([doc, score], i) => {
    console.log(`   ${i + 1}. Score: ${score.toFixed(4)} - "${doc.pageContent.substring(0, 40)}..."`);
  });

  // 7. Test filtered search
  console.log('\n7️⃣  Testing filtered similarity search...');
  const filteredResults = await vectorStore.similaritySearch(
    "programming languages", 
    2, 
    { topic: "programming" }
  );
  console.log('✅ Filtered results (topic=programming):');
  filteredResults.forEach((doc, i) => {
    console.log(`   ${i + 1}. "${doc.pageContent.substring(0, 50)}..."`);
  });

  // 8. Test vector store statistics
  console.log('\n8️⃣  Vector store statistics:');
  console.log(`   Total documents: ${vectorStore.getDocumentCount()}`);
  console.log(`   All documents:`, vectorStore.getAllDocuments().length);

  // 9. Test cosine similarity calculation
  console.log('\n9️⃣  Testing cosine similarity between vectors...');
  const vec1 = await embeddings.embedQuery("artificial intelligence");
  const vec2 = await embeddings.embedQuery("machine learning");
  const vec3 = await embeddings.embedQuery("cooking recipes");
  
  // Calculate similarity manually
  const cosineSim = (a: number[], b: number[]) => {
    let dot = 0, normA = 0, normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  };

  console.log(`   Similarity (AI vs ML): ${cosineSim(vec1, vec2).toFixed(4)}`);
  console.log(`   Similarity (AI vs Cooking): ${cosineSim(vec1, vec3).toFixed(4)}`);

  // 10. Test deletion
  console.log('\n🔟 Testing document deletion...');
  await vectorStore.delete({ filter: { topic: "ai" } });
  console.log(`✅ Deleted documents with topic="ai"`);
  console.log(`   Remaining documents: ${vectorStore.getDocumentCount()}`);

  console.log('\n' + '=' .repeat(50));
  console.log('✅ All vector embedding tests completed successfully!');
}

// Run tests
testEmbeddings().catch(console.error);