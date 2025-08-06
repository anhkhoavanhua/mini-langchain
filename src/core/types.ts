/**
 * Core types and interfaces for the mini-langchain framework
 */

// Base Message Types
export interface BaseMessage {
  content: string;
  additionalKwargs?: Record<string, any>;
}

export interface HumanMessage extends BaseMessage {
  type: 'human';
}

export interface AIMessage extends BaseMessage {
  type: 'ai';
}

export interface SystemMessage extends BaseMessage {
  type: 'system';
}

export interface FunctionMessage extends BaseMessage {
  type: 'function';
  name: string;
}

export type Message = HumanMessage | AIMessage | SystemMessage | FunctionMessage;

// LLM Types
export interface LLMResult {
  text: string;
  message?: AIMessage;
  llmOutput?: Record<string, any>;
}

export interface GenerationChunk {
  text: string;
  generationInfo?: Record<string, any>;
}

export interface LLMCallOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stop?: string[];
  timeout?: number;
  signal?: AbortSignal;
}

// Chain Types
export interface ChainValues {
  [key: string]: any;
}

export interface ChainCall {
  inputs: ChainValues;
  outputs?: ChainValues;
  error?: Error;
}

// Tool Types
export interface Tool {
  name: string;
  description: string;
  call(input: string): Promise<string>;
}

export interface ToolCall {
  tool: string;
  toolInput: string;
  toolOutput?: string;
  error?: Error;
}

// Memory Types
export interface ChatMemory {
  chatHistory: Message[];
  addUserMessage(message: string): void;
  addAIMessage(message: string): void;
  clear(): void;
  getMessages(): Message[];
}

// Agent Types
export interface AgentAction {
  tool: string;
  toolInput: string;
  log: string;
}

export interface AgentFinish {
  returnValues: Record<string, any>;
  log: string;
}

export interface AgentStep {
  action: AgentAction;
  observation: string;
}

export type AgentOutputParser = {
  parse(text: string): AgentAction | AgentFinish;
};

// Prompt Types
export interface PromptTemplate {
  template: string;
  inputVariables: string[];
  format(values: Record<string, any>): string;
}

// Callback Types
export interface BaseCallbackHandler {
  handleLLMStart?(llm: string, prompts: string[]): void | Promise<void>;
  handleLLMEnd?(output: LLMResult): void | Promise<void>;
  handleLLMError?(error: Error): void | Promise<void>;
  handleChainStart?(chain: string, inputs: ChainValues): void | Promise<void>;
  handleChainEnd?(outputs: ChainValues): void | Promise<void>;
  handleChainError?(error: Error): void | Promise<void>;
  handleToolStart?(tool: string, input: string): void | Promise<void>;
  handleToolEnd?(output: string): void | Promise<void>;
  handleToolError?(error: Error): void | Promise<void>;
}

// Document Types
export interface Document {
  pageContent: string;
  metadata: Record<string, any>;
}

// Embedding Types
export interface Embeddings {
  embedDocuments(documents: string[]): Promise<number[][]>;
  embedQuery(document: string): Promise<number[]>;
}

// Vector Store Types
export interface VectorStore {
  addDocuments(documents: Document[]): Promise<void>;
  similaritySearch(query: string, k?: number): Promise<Document[]>;
  similaritySearchWithScore(query: string, k?: number): Promise<[Document, number][]>;
}

// Loader Types
export interface DocumentLoader {
  load(): Promise<Document[]>;
}

// Splitter Types
export interface TextSplitter {
  splitText(text: string): Promise<string[]>;
  splitDocuments(documents: Document[]): Promise<Document[]>;
}
