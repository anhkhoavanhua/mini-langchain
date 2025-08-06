/**
 * Mini-LangChain - A minimal implementation of LangChain-like framework
 */

// Core types
export * from './core/types';

// LLMs
export { BaseLLM, BaseChatLLM } from './llms/base';
export { OpenAI, createOpenAIFromEnv } from './llms/openai';
export { Gemini, createGeminiFromEnv } from './llms/gemini';

// Prompts
export { PromptTemplate, ChatPromptTemplate, PromptTemplates } from './prompts/prompt';

// Memory
export { 
  BaseMemory,
  ChatMessageHistory,
  ConversationBufferMemory,
  ConversationBufferWindowMemory,
  ConversationSummaryMemory,
  EntityMemory
} from './memory/memory';

// Chains
export { BaseChain, SimpleSequentialChain, SequentialChain } from './chains/base';
export { LLMChain, ConversationChain, QAChain } from './chains/llm';

// Router
export { LLMRouter, RouterConfig, TaskType, RoutingContext } from './router/router';

// Optimizer
export { PromptOptimizer, OptimizerConfig, OptimizationStrategy, OptimizationResult } from './optimizer/prompt-optimizer';

// Tools
export { 
  Tool,
  BaseTool,
  ToolManager,
  ToolExecutionResult 
} from './tools/base';
export { CalculatorTool, AdvancedCalculatorTool } from './tools/calculator';
export { SearchTool } from './tools/search';
export { DateTimeTool } from './tools/datetime';
export { WeatherTool } from './tools/weather';

// Agents
export {
  BaseAgent,
  AgentConfig,
  AgentAction,
  AgentFinish,
  AgentStep,
  AgentExecutor,
  isAgentFinish
} from './agents/base';
export { ReActAgent, createReActAgent } from './agents/react';

// Vector Stores
export { 
  VectorStore,
  Embeddings,
  VectorStoreSearchType,
  VectorStoreSearchParams
} from './vectorstores/base';
export { MemoryVectorStore } from './vectorstores/memory';

// Embeddings
export { BaseEmbeddings } from './embeddings/base';
export { FakeEmbeddings } from './embeddings/fake';

// Document Loaders
export { BaseDocumentLoader, BaseFileLoader } from './document_loaders/base';
export { TextLoader } from './document_loaders/text';
export { DirectoryLoader } from './document_loaders/directory';

// Text Splitters
export { BaseTextSplitter, TextSplitterParams } from './text_splitters/base';
export { RecursiveCharacterTextSplitter, RecursiveCharacterTextSplitterForLanguage } from './text_splitters/recursive';
export { CharacterTextSplitter, TokenTextSplitter } from './text_splitters/character';

// Retrieval Chains
export {
  BaseRetriever,
  VectorStoreRetriever,
  RetrievalQAChain,
  ConversationalRetrievalChain
} from './chains/retrieval';

// Re-export commonly used types for convenience
export type {
  Message,
  HumanMessage,
  AIMessage,
  SystemMessage,
  LLMResult,
  ChainValues,
  Document
} from './core/types';
