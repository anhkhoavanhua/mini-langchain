import { BaseChain } from './base';
import { BaseLLM } from '../llms/base';
import { PromptTemplate, ChatPromptTemplate } from '../prompts/prompt';
import { 
  ChainValues, 
  BaseCallbackHandler,
  Message,
  HumanMessage,
  AIMessage
} from '../core/types';
import { BaseMemory } from '../memory/memory';

/**
 * Chain to run a prompt through an LLM
 */
export class LLMChain extends BaseChain {
  private llm: BaseLLM;
  private prompt: PromptTemplate | ChatPromptTemplate;
  private outputKey: string;

  constructor(config: {
    llm: BaseLLM;
    prompt: PromptTemplate | ChatPromptTemplate;
    outputKey?: string;
    memory?: BaseMemory;
    callbacks?: BaseCallbackHandler[];
    verbose?: boolean;
  }) {
    super(config);
    this.llm = config.llm;
    this.prompt = config.prompt;
    this.outputKey = config.outputKey || 'text';
  }

  get inputKeys(): string[] {
    // Get input variables from prompt, excluding memory variables
    if (this.prompt instanceof PromptTemplate) {
      const promptInputs = this.prompt.inputVariables;
      if (this.memory) {
        const memoryVars = this.memory.memoryVariables;
        return promptInputs.filter(v => !memoryVars.includes(v));
      }
      return promptInputs;
    } else if (this.prompt instanceof ChatPromptTemplate) {
      // For ChatPromptTemplate, we need to extract variables from all message templates
      // This is a simplified version - in reality we'd need to parse the templates
      return ['input']; // Default for now
    }
    return [];
  }

  get outputKeys(): string[] {
    return [this.outputKey];
  }

  async call(
    inputs: ChainValues,
    callbacks?: BaseCallbackHandler[]
  ): Promise<ChainValues> {
    const allCallbacks = [...this.callbacks, ...(callbacks || [])];

    // Format the prompt
    let formattedPrompt: string | Message[];
    
    if (this.prompt instanceof PromptTemplate) {
      formattedPrompt = this.prompt.format(inputs);
    } else if (this.prompt instanceof ChatPromptTemplate) {
      const chatValue = this.prompt.format(inputs);
      formattedPrompt = chatValue.messages.map(msg => {
        // Convert to our Message type
        if (msg.role === 'system') {
          return { type: 'system', content: msg.content } as Message;
        } else if (msg.role === 'user' || msg.role === 'human') {
          return { type: 'human', content: msg.content } as Message;
        } else if (msg.role === 'assistant' || msg.role === 'ai') {
          return { type: 'ai', content: msg.content } as Message;
        } else {
          return { type: 'human', content: msg.content } as Message;
        }
      });
    } else {
      throw new Error('Invalid prompt type');
    }

    // Call the LLM
    let result: string;
    
    if (typeof formattedPrompt === 'string') {
      result = await this.llm.call(formattedPrompt);
    } else {
      const llmResult = await this.llm.generate(formattedPrompt);
      result = llmResult.text;
    }

    return { [this.outputKey]: result };
  }

  /**
   * Format the prompt with the inputs
   */
  async prepPrompt(inputs: ChainValues): Promise<string | Message[]> {
    if (this.prompt instanceof PromptTemplate) {
      return this.prompt.format(inputs);
    } else if (this.prompt instanceof ChatPromptTemplate) {
      const chatValue = this.prompt.format(inputs);
      return chatValue.messages.map(msg => {
        if (msg.role === 'system') {
          return { type: 'system', content: msg.content } as Message;
        } else if (msg.role === 'user' || msg.role === 'human') {
          return { type: 'human', content: msg.content } as Message;
        } else if (msg.role === 'assistant' || msg.role === 'ai') {
          return { type: 'ai', content: msg.content } as Message;
        } else {
          return { type: 'human', content: msg.content } as Message;
        }
      });
    }
    throw new Error('Invalid prompt type');
  }

  /**
   * Stream the response
   */
  async *streamResponse(inputs: ChainValues): AsyncGenerator<string> {
    const formattedPrompt = await this.prepPrompt(inputs);
    
    if (typeof formattedPrompt === 'string') {
      const messages: Message[] = [{ type: 'human', content: formattedPrompt }];
      for await (const chunk of this.llm.stream(messages)) {
        yield chunk.text;
      }
    } else {
      for await (const chunk of this.llm.stream(formattedPrompt)) {
        yield chunk.text;
      }
    }
  }

  /**
   * Create an LLMChain from a prompt template string
   */
  static fromLLM(
    llm: BaseLLM,
    prompt: string,
    config?: {
      outputKey?: string;
      memory?: BaseMemory;
    }
  ): LLMChain {
    const promptTemplate = PromptTemplate.fromTemplate(prompt);
    return new LLMChain({
      llm,
      prompt: promptTemplate,
      ...config
    });
  }
}

/**
 * Conversation Chain - a chain specifically for conversations
 */
export class ConversationChain extends LLMChain {
  constructor(config: {
    llm: BaseLLM;
    prompt?: PromptTemplate | ChatPromptTemplate;
    outputKey?: string;
    memory?: BaseMemory;
    callbacks?: BaseCallbackHandler[];
    verbose?: boolean;
  }) {
    // Default conversation prompt
    const defaultPrompt = new PromptTemplate({
      template: `The following is a friendly conversation between a human and an AI. The AI is talkative and provides lots of specific details from its context. If the AI does not know the answer to a question, it truthfully says it does not know.

Current conversation:
{history}
Human: {input}
AI:`,
      inputVariables: ['history', 'input']
    });

    super({
      ...config,
      prompt: config.prompt || defaultPrompt
    });
  }

  get inputKeys(): string[] {
    // For conversation chain, we typically just need 'input'
    // The history comes from memory
    return ['input'];
  }
}

/**
 * Question-Answering Chain
 */
export class QAChain extends BaseChain {
  private llm: BaseLLM;
  private prompt: PromptTemplate;
  private inputKey: string;
  private documentVariableName: string;
  private outputKey: string;

  constructor(config: {
    llm: BaseLLM;
    prompt?: PromptTemplate;
    inputKey?: string;
    documentVariableName?: string;
    outputKey?: string;
    memory?: BaseMemory;
  }) {
    super(config);
    this.llm = config.llm;
    this.inputKey = config.inputKey || 'question';
    this.documentVariableName = config.documentVariableName || 'context';
    this.outputKey = config.outputKey || 'answer';

    // Default QA prompt
    const defaultPrompt = new PromptTemplate({
      template: `Use the following pieces of context to answer the question at the end. If you don't know the answer, just say that you don't know, don't try to make up an answer.

{context}

Question: {question}
Answer:`,
      inputVariables: ['context', 'question']
    });

    this.prompt = config.prompt || defaultPrompt;
  }

  get inputKeys(): string[] {
    return [this.inputKey, this.documentVariableName];
  }

  get outputKeys(): string[] {
    return [this.outputKey];
  }

  async call(
    inputs: ChainValues,
    callbacks?: BaseCallbackHandler[]
  ): Promise<ChainValues> {
    const question = inputs[this.inputKey];
    const context = inputs[this.documentVariableName];

    const formattedPrompt = this.prompt.format({
      [this.inputKey]: question,
      [this.documentVariableName]: context
    });

    const answer = await this.llm.call(formattedPrompt);

    return { [this.outputKey]: answer };
  }

  /**
   * Create a QA chain from documents
   */
  static fromDocuments(
    llm: BaseLLM,
    documents: Array<{ pageContent: string; metadata?: any }>,
    config?: {
      prompt?: PromptTemplate;
      inputKey?: string;
      outputKey?: string;
    }
  ): QAChain {
    // Combine documents into context
    const context = documents.map(doc => doc.pageContent).join('\n\n');

    return new QAChain({
      llm,
      ...config
    });
  }
}
