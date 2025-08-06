/**
 * Retrieval-based chains for RAG
 */

import { BaseChain } from './base';
import { BaseChatLLM } from '../llms/base';
import { VectorStore } from '../vectorstores/base';
import { Document, ChainValues } from '../core/types';
import { PromptTemplate } from '../prompts/prompt';

/**
 * Base retriever interface
 */
export interface BaseRetriever {
  getRelevantDocuments(query: string): Promise<Document[]>;
}

/**
 * Vector store retriever
 */
export class VectorStoreRetriever implements BaseRetriever {
  private vectorStore: VectorStore;
  private k: number;
  private filter?: Record<string, any>;
  private searchType: 'similarity' | 'mmr';
  private searchKwargs: Record<string, any>;

  constructor(config: {
    vectorStore: VectorStore;
    k?: number;
    filter?: Record<string, any>;
    searchType?: 'similarity' | 'mmr';
    searchKwargs?: Record<string, any>;
  }) {
    this.vectorStore = config.vectorStore;
    this.k = config.k || 4;
    this.filter = config.filter;
    this.searchType = config.searchType || 'similarity';
    this.searchKwargs = config.searchKwargs || {};
  }

  async getRelevantDocuments(query: string): Promise<Document[]> {
    if (this.searchType === 'mmr') {
      return this.vectorStore.maxMarginalRelevanceSearch(query, {
        k: this.k,
        filter: this.filter,
        ...this.searchKwargs
      });
    } else {
      return this.vectorStore.similaritySearch(query, this.k, this.filter);
    }
  }
}

/**
 * Retrieval QA Chain
 */
export class RetrievalQAChain extends BaseChain {
  private llm: BaseChatLLM;
  private retriever: BaseRetriever;
  private prompt: PromptTemplate;
  private inputKey = 'query';
  private outputKey = 'answer';

  constructor(config: {
    llm: BaseChatLLM;
    retriever: BaseRetriever;
    prompt?: PromptTemplate;
    inputKey?: string;
    outputKey?: string;
  }) {
    super();
    this.llm = config.llm;
    this.retriever = config.retriever;
    this.inputKey = config.inputKey || 'query';
    this.outputKey = config.outputKey || 'answer';
    
    // Default QA prompt
    this.prompt = config.prompt || PromptTemplate.fromTemplate(
      `Use the following pieces of context to answer the question at the end. If you don't know the answer, just say that you don't know, don't try to make up an answer.

Context:
{context}

Question: {question}

Answer:`
    );
  }

  get inputKeys(): string[] {
    return [this.inputKey];
  }

  get outputKeys(): string[] {
    return [this.outputKey];
  }

  async call(inputs: ChainValues): Promise<ChainValues> {
    const query = inputs[this.inputKey];
    
    // Retrieve relevant documents
    const docs = await this.retriever.getRelevantDocuments(query);
    
    // Format context
    const context = docs
      .map(doc => doc.pageContent)
      .join('\n\n');
    
    // Create prompt
    const prompt = await this.prompt.format({
      context,
      question: query
    });
    
    // Get answer from LLM
    const answer = await this.llm.call(prompt);
    
    return {
      [this.outputKey]: answer,
      source_documents: docs
    };
  }

  static fromLLM(
    llm: BaseChatLLM,
    retriever: BaseRetriever,
    options?: {
      prompt?: PromptTemplate;
      inputKey?: string;
      outputKey?: string;
    }
  ): RetrievalQAChain {
    return new RetrievalQAChain({
      llm,
      retriever,
      ...options
    });
  }
}

/**
 * Conversational Retrieval Chain
 */
export class ConversationalRetrievalChain extends BaseChain {
  private llm: BaseChatLLM;
  private retriever: BaseRetriever;
  private questionGeneratorPrompt: PromptTemplate;
  private qaPrompt: PromptTemplate;
  private inputKey = 'question';
  private outputKey = 'answer';
  private chatHistoryKey = 'chat_history';

  constructor(config: {
    llm: BaseChatLLM;
    retriever: BaseRetriever;
    questionGeneratorPrompt?: PromptTemplate;
    qaPrompt?: PromptTemplate;
    inputKey?: string;
    outputKey?: string;
    chatHistoryKey?: string;
  }) {
    super();
    this.llm = config.llm;
    this.retriever = config.retriever;
    this.inputKey = config.inputKey || 'question';
    this.outputKey = config.outputKey || 'answer';
    this.chatHistoryKey = config.chatHistoryKey || 'chat_history';
    
    // Default question generator prompt
    this.questionGeneratorPrompt = config.questionGeneratorPrompt || PromptTemplate.fromTemplate(
      `Given the following conversation and a follow up question, rephrase the follow up question to be a standalone question.

Chat History:
{chat_history}

Follow Up Input: {question}

Standalone question:`
    );
    
    // Default QA prompt
    this.qaPrompt = config.qaPrompt || PromptTemplate.fromTemplate(
      `Use the following pieces of context to answer the question at the end. If you don't know the answer, just say that you don't know, don't try to make up an answer.

Context:
{context}

Question: {question}

Answer:`
    );
  }

  get inputKeys(): string[] {
    return [this.inputKey, this.chatHistoryKey];
  }

  get outputKeys(): string[] {
    return [this.outputKey];
  }

  async call(inputs: ChainValues): Promise<ChainValues> {
    const question = inputs[this.inputKey];
    const chatHistory = inputs[this.chatHistoryKey] || '';
    
    // Generate standalone question if there's chat history
    let standaloneQuestion = question;
    if (chatHistory) {
      const questionPrompt = await this.questionGeneratorPrompt.format({
        chat_history: chatHistory,
        question
      });
      standaloneQuestion = await this.llm.call(questionPrompt);
    }
    
    // Retrieve relevant documents
    const docs = await this.retriever.getRelevantDocuments(standaloneQuestion);
    
    // Format context
    const context = docs
      .map(doc => doc.pageContent)
      .join('\n\n');
    
    // Create QA prompt
    const qaPrompt = await this.qaPrompt.format({
      context,
      question: standaloneQuestion
    });
    
    // Get answer from LLM
    const answer = await this.llm.call(qaPrompt);
    
    return {
      [this.outputKey]: answer,
      source_documents: docs,
      standalone_question: standaloneQuestion
    };
  }

  static fromLLM(
    llm: BaseChatLLM,
    retriever: BaseRetriever,
    options?: {
      questionGeneratorPrompt?: PromptTemplate;
      qaPrompt?: PromptTemplate;
      inputKey?: string;
      outputKey?: string;
      chatHistoryKey?: string;
    }
  ): ConversationalRetrievalChain {
    return new ConversationalRetrievalChain({
      llm,
      retriever,
      ...options
    });
  }
}