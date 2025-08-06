/**
 * Integration: Mini-LangChain + Mem0 for Socrates Code
 * Bổ sung các tính năng mà Mem0 chưa có hoặc cần optimize
 */

import { 
  FakeEmbeddings, 
  MemoryVectorStore, 
  Document,
  RecursiveCharacterTextSplitter,
  CharacterTextSplitter
} from './src/index';

/**
 * Enhanced RAG Manager - Kết hợp Mem0 + Mini-LangChain
 * Bổ sung những gì Mem0 thiếu hoặc cần cải thiện
 */
class EnhancedRAGManager {
  private localVectorStore: MemoryVectorStore;
  private embeddings: FakeEmbeddings;
  private textSplitter: RecursiveCharacterTextSplitter;
  
  // Caches for performance
  private semanticCache: Map<string, any> = new Map();
  private embeddingCache: Map<string, number[]> = new Map();
  private queryResultCache: Map<string, Document[]> = new Map();
  
  // Specialized stores for different data types
  private codeSnippetStore: MemoryVectorStore;
  private conversationStore: MemoryVectorStore;
  private learningPathStore: MemoryVectorStore;
  private assessmentStore: MemoryVectorStore;

  constructor() {
    // Initialize embeddings with 384 dimensions (faster than OpenAI's 1536)
    this.embeddings = new FakeEmbeddings(384);
    
    // Main vector store
    this.localVectorStore = new MemoryVectorStore(this.embeddings);
    
    // Specialized stores for different contexts
    this.codeSnippetStore = new MemoryVectorStore(this.embeddings);
    this.conversationStore = new MemoryVectorStore(this.embeddings);
    this.learningPathStore = new MemoryVectorStore(this.embeddings);
    this.assessmentStore = new MemoryVectorStore(this.embeddings);
    
    // Text splitter for long documents
    this.textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 500,
      chunkOverlap: 50,
      separators: ["\n\n", "\n", ".", "!", "?", ",", " ", ""]
    });
  }

  // ============== 1. SEMANTIC CACHING ==============
  /**
   * Tính năng Mem0 KHÔNG có: Cache semantic search results
   * Giảm latency và API calls
   */
  async cachedSemanticSearch(
    query: string, 
    k: number = 5,
    useCache: boolean = true
  ): Promise<Document[]> {
    const cacheKey = `${query}_${k}`;
    
    // Check cache first
    if (useCache && this.queryResultCache.has(cacheKey)) {
      console.log('🚀 Cache hit for query:', query.substring(0, 30) + '...');
      return this.queryResultCache.get(cacheKey)!;
    }
    
    // Perform search
    const results = await this.localVectorStore.similaritySearch(query, k);
    
    // Cache results
    this.queryResultCache.set(cacheKey, results);
    
    // Implement LRU cache (keep only 100 most recent)
    if (this.queryResultCache.size > 100) {
      const firstKey = this.queryResultCache.keys().next().value;
      if (firstKey) {
        this.queryResultCache.delete(firstKey);
      }
    }
    
    return results;
  }

  // ============== 2. HYBRID SEARCH ==============
  /**
   * Tính năng Mem0 KHÔNG có: Hybrid search kết hợp keyword + semantic
   */
  async hybridSearch(
    query: string,
    k: number = 5,
    keywords?: string[]
  ): Promise<Document[]> {
    // Semantic search
    const semanticResults = await this.localVectorStore.similaritySearchWithScore(query, k * 2);
    
    // Keyword filtering if provided
    let filteredResults = semanticResults;
    if (keywords && keywords.length > 0) {
      filteredResults = semanticResults.filter(([doc, score]) => {
        const content = doc.pageContent.toLowerCase();
        return keywords.some(keyword => content.includes(keyword.toLowerCase()));
      });
    }
    
    // Re-rank based on combined score
    const rerankedResults = filteredResults.map(([doc, semanticScore]) => {
      let combinedScore = semanticScore;
      
      // Boost score if keywords match
      if (keywords) {
        const keywordMatches = keywords.filter(kw => 
          doc.pageContent.toLowerCase().includes(kw.toLowerCase())
        ).length;
        combinedScore += keywordMatches * 0.1;
      }
      
      // Boost score based on metadata
      if (doc.metadata?.importance === 'high') {
        combinedScore += 0.2;
      }
      
      return { doc, score: combinedScore };
    });
    
    // Sort by combined score and return top k
    rerankedResults.sort((a, b) => b.score - a.score);
    return rerankedResults.slice(0, k).map(r => r.doc);
  }

  // ============== 3. DOCUMENT CHUNKING & PROCESSING ==============
  /**
   * Tính năng Mem0 HẠN CHẾ: Advanced document chunking
   */
  async processLongDocument(
    text: string,
    metadata: Record<string, any> = {}
  ): Promise<string[]> {
    // Split into chunks with overlap
    const chunks = await this.textSplitter.splitText(text);
    
    // Create documents with chunk metadata
    const documents = chunks.map((chunk, index) => ({
      pageContent: chunk,
      metadata: {
        ...metadata,
        chunkIndex: index,
        totalChunks: chunks.length,
        chunkSize: chunk.length,
        originalLength: text.length
      }
    }));
    
    // Add to vector store
    const ids = await this.localVectorStore.addDocuments(documents);
    console.log(`📄 Processed document into ${chunks.length} chunks`);
    
    return ids;
  }

  // ============== 4. MULTI-MODAL CONTEXT ==============
  /**
   * Tính năng Mem0 KHÔNG có: Store different types of learning materials
   */
  async storeMultiModalContent(
    userId: string,
    contentType: 'code' | 'conversation' | 'assessment' | 'learning_path',
    content: string,
    metadata: Record<string, any> = {}
  ): Promise<void> {
    const doc: Document = {
      pageContent: content,
      metadata: {
        ...metadata,
        userId,
        contentType,
        timestamp: new Date().toISOString()
      }
    };
    
    // Store in specialized vector store based on type
    switch (contentType) {
      case 'code':
        await this.codeSnippetStore.addDocuments([doc]);
        console.log('💻 Stored code snippet');
        break;
      case 'conversation':
        await this.conversationStore.addDocuments([doc]);
        console.log('💬 Stored conversation');
        break;
      case 'assessment':
        await this.assessmentStore.addDocuments([doc]);
        console.log('📊 Stored assessment');
        break;
      case 'learning_path':
        await this.learningPathStore.addDocuments([doc]);
        console.log('🎯 Stored learning path');
        break;
    }
  }

  // ============== 5. CONTEXTUAL LEARNING PATHS ==============
  /**
   * Tính năng Mem0 CƠ BẢN: Enhanced learning path generation
   */
  async generatePersonalizedLearningPath(
    userId: string,
    subject: string,
    currentLevel: 'beginner' | 'intermediate' | 'advanced'
  ): Promise<any> {
    // Get user's past assessments
    const assessments = await this.assessmentStore.similaritySearch(
      `user ${userId} assessment ${subject}`,
      5,
      { userId, contentType: 'assessment' }
    );
    
    // Get relevant learning materials
    const learningMaterials = await this.learningPathStore.similaritySearch(
      `${subject} ${currentLevel}`,
      10,
      { subject }
    );
    
    // Get conversation history to understand learning style
    const conversations = await this.conversationStore.similaritySearch(
      `user ${userId} ${subject}`,
      5,
      { userId }
    );
    
    // Analyze and create personalized path
    const learningPath = {
      userId,
      subject,
      currentLevel,
      assessmentHistory: assessments.map(a => ({
        score: a.metadata?.score,
        date: a.metadata?.timestamp,
        topics: a.metadata?.topics
      })),
      recommendedTopics: this.extractTopics(learningMaterials),
      learningStyle: this.analyzeLearningStyle(conversations),
      nextSteps: this.generateNextSteps(currentLevel, assessments)
    };
    
    return learningPath;
  }

  // ============== 6. REAL-TIME SIMILARITY SCORING ==============
  /**
   * Tính năng Mem0 KHÔNG có: Real-time similarity comparison
   */
  async compareResponses(
    studentAnswer: string,
    correctAnswer: string,
    threshold: number = 0.7
  ): Promise<{
    similarity: number,
    isCorrect: boolean,
    feedback: string
  }> {
    // Get embeddings for both answers
    const studentEmbedding = await this.embeddings.embedQuery(studentAnswer);
    const correctEmbedding = await this.embeddings.embedQuery(correctAnswer);
    
    // Calculate cosine similarity
    const similarity = this.cosineSimilarity(studentEmbedding, correctEmbedding);
    
    // Generate feedback based on similarity
    let feedback = '';
    if (similarity > 0.9) {
      feedback = 'Excellent! Your answer is very accurate.';
    } else if (similarity > 0.7) {
      feedback = 'Good! Your answer captures the main concepts.';
    } else if (similarity > 0.5) {
      feedback = 'Partial understanding. Let\'s explore this further.';
    } else {
      feedback = 'Let\'s approach this from a different angle.';
    }
    
    return {
      similarity,
      isCorrect: similarity >= threshold,
      feedback
    };
  }

  // ============== 7. CONVERSATION SUMMARIZATION ==============
  /**
   * Tính năng Mem0 CƠ BẢN: Advanced conversation summarization
   */
  async summarizeConversation(
    messages: Array<{role: string, content: string}>,
    maxLength: number = 500
  ): Promise<string> {
    // Extract key points from conversation
    const keyPoints: string[] = [];
    
    for (const msg of messages) {
      if (msg.content.length > 50) {
        // Split long messages and extract important parts
        const chunks = await this.textSplitter.splitText(msg.content);
        if (chunks.length > 0) {
          keyPoints.push(`${msg.role}: ${chunks[0].substring(0, 100)}...`);
        }
      } else {
        keyPoints.push(`${msg.role}: ${msg.content}`);
      }
    }
    
    // Create embeddings for key points and cluster similar ones
    const embeddings = await this.embeddings.embedDocuments(keyPoints);
    
    // Simple clustering - group similar points
    const clusters = this.clusterPoints(embeddings, keyPoints);
    
    // Generate summary from clusters
    let summary = 'Conversation Summary:\n';
    clusters.forEach((cluster, idx) => {
      summary += `${idx + 1}. ${cluster.representative}\n`;
    });
    
    return summary.substring(0, maxLength);
  }

  // ============== 8. INCREMENTAL LEARNING ==============
  /**
   * Tính năng Mem0 KHÔNG có: Incremental knowledge update
   */
  async updateKnowledge(
    topic: string,
    newInformation: string,
    confidence: number = 0.8
  ): Promise<void> {
    // Search for existing knowledge on topic
    const existing = await this.localVectorStore.similaritySearchWithScore(topic, 3);
    
    // Check if update is needed
    let shouldUpdate = true;
    for (const [doc, score] of existing) {
      if (score > 0.95) {
        // Very similar content already exists
        shouldUpdate = false;
        console.log('ℹ️ Similar knowledge already exists, skipping update');
        break;
      }
    }
    
    if (shouldUpdate) {
      // Add new knowledge with confidence score
      await this.localVectorStore.addDocuments([{
        pageContent: newInformation,
        metadata: {
          topic,
          confidence,
          updateTime: new Date().toISOString(),
          version: existing.length + 1
        }
      }]);
      console.log('✅ Knowledge base updated with new information');
    }
  }

  // ============== HELPER METHODS ==============
  
  private cosineSimilarity(a: number[], b: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
  
  private extractTopics(documents: Document[]): string[] {
    const topics = new Set<string>();
    documents.forEach(doc => {
      if (doc.metadata?.topics) {
        if (Array.isArray(doc.metadata.topics)) {
          doc.metadata.topics.forEach((t: string) => topics.add(t));
        } else {
          topics.add(doc.metadata.topics);
        }
      }
    });
    return Array.from(topics);
  }
  
  private analyzeLearningStyle(conversations: Document[]): string {
    // Simple analysis based on conversation patterns
    let visualCount = 0;
    let practicalCount = 0;
    let theoreticalCount = 0;
    
    conversations.forEach(conv => {
      const content = conv.pageContent.toLowerCase();
      if (content.includes('show') || content.includes('diagram') || content.includes('picture')) {
        visualCount++;
      }
      if (content.includes('example') || content.includes('practice') || content.includes('try')) {
        practicalCount++;
      }
      if (content.includes('why') || content.includes('theory') || content.includes('concept')) {
        theoreticalCount++;
      }
    });
    
    if (visualCount > practicalCount && visualCount > theoreticalCount) {
      return 'visual';
    } else if (practicalCount > theoreticalCount) {
      return 'practical';
    } else {
      return 'theoretical';
    }
  }
  
  private generateNextSteps(
    level: string,
    assessments: Document[]
  ): string[] {
    const avgScore = assessments.reduce((acc, a) => 
      acc + (a.metadata?.score || 0), 0
    ) / (assessments.length || 1);
    
    if (avgScore > 80) {
      return ['Move to next level', 'Try advanced problems', 'Explore related topics'];
    } else if (avgScore > 60) {
      return ['Practice more problems', 'Review weak areas', 'Take practice quiz'];
    } else {
      return ['Review fundamentals', 'Work with tutor', 'Start with basics'];
    }
  }
  
  private clusterPoints(
    embeddings: number[][],
    points: string[]
  ): Array<{representative: string, members: string[]}> {
    // Simple clustering - group by similarity threshold
    const clusters: Array<{representative: string, members: string[]}> = [];
    const used = new Set<number>();
    
    for (let i = 0; i < embeddings.length; i++) {
      if (used.has(i)) continue;
      
      const cluster = {
        representative: points[i],
        members: [points[i]]
      };
      
      for (let j = i + 1; j < embeddings.length; j++) {
        if (used.has(j)) continue;
        
        const similarity = this.cosineSimilarity(embeddings[i], embeddings[j]);
        if (similarity > 0.7) {
          cluster.members.push(points[j]);
          used.add(j);
        }
      }
      
      clusters.push(cluster);
      used.add(i);
    }
    
    return clusters;
  }

  // ============== PUBLIC API ==============
  
  getStats() {
    return {
      mainStore: this.localVectorStore.getDocumentCount(),
      codeStore: this.codeSnippetStore.getDocumentCount(),
      conversationStore: this.conversationStore.getDocumentCount(),
      learningStore: this.learningPathStore.getDocumentCount(),
      assessmentStore: this.assessmentStore.getDocumentCount(),
      cacheSize: this.queryResultCache.size,
      embeddingCacheSize: this.embeddingCache.size
    };
  }
}

// ============== DEMO USAGE ==============
async function demonstrateIntegration() {
  console.log('🚀 Demonstrating Mini-LangChain + Mem0 Integration\n');
  console.log('=' .repeat(60));
  
  const enhancedRAG = new EnhancedRAGManager();
  
  // 1. Test Semantic Caching
  console.log('\n1️⃣ SEMANTIC CACHING (Mem0 không có)');
  console.log('-'.repeat(40));
  
  // First search - no cache
  console.time('First search');
  await enhancedRAG.cachedSemanticSearch('How to solve quadratic equations?');
  console.timeEnd('First search');
  
  // Second search - from cache
  console.time('Cached search');
  await enhancedRAG.cachedSemanticSearch('How to solve quadratic equations?');
  console.timeEnd('Cached search');
  
  // 2. Test Hybrid Search
  console.log('\n2️⃣ HYBRID SEARCH (Mem0 không có)');
  console.log('-'.repeat(40));
  
  // Add some test documents
  await enhancedRAG['localVectorStore'].addDocuments([
    { pageContent: 'Python is great for machine learning and AI', metadata: { language: 'python' } },
    { pageContent: 'JavaScript excels at web development', metadata: { language: 'javascript' } },
    { pageContent: 'Machine learning requires good math skills', metadata: { topic: 'ml' } }
  ]);
  
  const hybridResults = await enhancedRAG.hybridSearch(
    'programming for AI',
    3,
    ['python', 'machine']
  );
  console.log(`Found ${hybridResults.length} results with hybrid search`);
  
  // 3. Test Document Chunking
  console.log('\n3️⃣ DOCUMENT CHUNKING (Mem0 hạn chế)');
  console.log('-'.repeat(40));
  
  const longDocument = `
    Introduction to Machine Learning:
    Machine learning is a subset of artificial intelligence that focuses on building systems that learn from data.
    
    Types of Machine Learning:
    1. Supervised Learning: The algorithm learns from labeled training data.
    2. Unsupervised Learning: The algorithm finds patterns in unlabeled data.
    3. Reinforcement Learning: The algorithm learns through interaction with an environment.
    
    Applications include computer vision, natural language processing, and recommendation systems.
  `;
  
  await enhancedRAG.processLongDocument(longDocument, { topic: 'ml-intro' });
  
  // 4. Test Multi-Modal Storage
  console.log('\n4️⃣ MULTI-MODAL CONTENT (Mem0 không có)');
  console.log('-'.repeat(40));
  
  await enhancedRAG.storeMultiModalContent(
    'user123',
    'code',
    'def fibonacci(n):\n    if n <= 1: return n\n    return fibonacci(n-1) + fibonacci(n-2)',
    { language: 'python', topic: 'recursion' }
  );
  
  await enhancedRAG.storeMultiModalContent(
    'user123',
    'assessment',
    'Quiz score: 85/100 on Python basics',
    { score: 85, subject: 'python' }
  );
  
  // 5. Test Response Comparison
  console.log('\n5️⃣ SIMILARITY SCORING (Mem0 không có)');
  console.log('-'.repeat(40));
  
  const comparison = await enhancedRAG.compareResponses(
    'Machine learning is when computers learn from data',
    'Machine learning is a type of AI where systems learn patterns from data',
    0.7
  );
  
  console.log(`Similarity: ${(comparison.similarity * 100).toFixed(1)}%`);
  console.log(`Is Correct: ${comparison.isCorrect}`);
  console.log(`Feedback: ${comparison.feedback}`);
  
  // 6. Test Learning Path Generation
  console.log('\n6️⃣ PERSONALIZED LEARNING PATHS (Mem0 cơ bản)');
  console.log('-'.repeat(40));
  
  const learningPath = await enhancedRAG.generatePersonalizedLearningPath(
    'user123',
    'python',
    'intermediate'
  );
  
  console.log('Learning Path Generated:');
  console.log(`- User: ${learningPath.userId}`);
  console.log(`- Subject: ${learningPath.subject}`);
  console.log(`- Level: ${learningPath.currentLevel}`);
  console.log(`- Learning Style: ${learningPath.learningStyle}`);
  console.log(`- Next Steps: ${learningPath.nextSteps.join(', ')}`);
  
  // 7. Show Statistics
  console.log('\n📊 SYSTEM STATISTICS');
  console.log('-'.repeat(40));
  console.log(enhancedRAG.getStats());
  
  console.log('\n' + '=' .repeat(60));
  console.log('✅ Integration demonstration completed!');
  
  console.log('\n🎯 TỔNG KẾT: Mini-LangChain bổ sung cho Mem0:');
  console.log('1. ⚡ Semantic Caching - Giảm latency');
  console.log('2. 🔍 Hybrid Search - Kết hợp keyword + semantic');
  console.log('3. 📄 Advanced Chunking - Xử lý documents tốt hơn');
  console.log('4. 🎨 Multi-Modal Storage - Lưu nhiều loại content');
  console.log('5. 📊 Similarity Scoring - So sánh câu trả lời real-time');
  console.log('6. 🎯 Learning Paths - Cá nhân hóa lộ trình học');
  console.log('7. 💾 Local Processing - Không phụ thuộc API');
  console.log('8. 🚀 Performance - Faster với in-memory store');
}

// Run demonstration
if (require.main === module) {
  demonstrateIntegration().catch(console.error);
}