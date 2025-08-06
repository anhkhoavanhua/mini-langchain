import { 
  ChatMemory as IChatMemory, 
  Message, 
  HumanMessage, 
  AIMessage,
  SystemMessage 
} from '../core/types';

/**
 * Base class for all memory implementations
 */
export abstract class BaseMemory {
  abstract get memoryVariables(): string[];
  abstract loadMemoryVariables(values: Record<string, any>): Record<string, any>;
  abstract saveContext(inputs: Record<string, any>, outputs: Record<string, any>): void;
  abstract clear(): void;
}

/**
 * Simple chat memory that stores conversation history
 */
export class ChatMessageHistory implements IChatMemory {
  chatHistory: Message[] = [];

  constructor(messages?: Message[]) {
    if (messages) {
      this.chatHistory = messages;
    }
  }

  addUserMessage(message: string): void {
    this.chatHistory.push({
      type: 'human',
      content: message
    });
  }

  addAIMessage(message: string): void {
    this.chatHistory.push({
      type: 'ai',
      content: message
    });
  }

  addSystemMessage(message: string): void {
    this.chatHistory.push({
      type: 'system',
      content: message
    });
  }

  addMessage(message: Message): void {
    this.chatHistory.push(message);
  }

  clear(): void {
    this.chatHistory = [];
  }

  getMessages(): Message[] {
    return this.chatHistory;
  }
}

/**
 * Buffer memory that maintains a conversation buffer
 */
export class ConversationBufferMemory extends BaseMemory {
  protected chatMemory: ChatMessageHistory;
  protected returnMessages: boolean;
  protected inputKey: string;
  protected outputKey: string;
  protected memoryKey: string;

  constructor(config?: {
    chatMemory?: ChatMessageHistory;
    returnMessages?: boolean;
    inputKey?: string;
    outputKey?: string;
    memoryKey?: string;
  }) {
    super();
    this.chatMemory = config?.chatMemory || new ChatMessageHistory();
    this.returnMessages = config?.returnMessages ?? true;
    this.inputKey = config?.inputKey || 'input';
    this.outputKey = config?.outputKey || 'output';
    this.memoryKey = config?.memoryKey || 'history';
  }

  get memoryVariables(): string[] {
    return [this.memoryKey];
  }

  loadMemoryVariables(_values: Record<string, any>): Record<string, any> {
    if (this.returnMessages) {
      return {
        [this.memoryKey]: this.chatMemory.getMessages()
      };
    } else {
      return {
        [this.memoryKey]: this.getBuffer()
      };
    }
  }

  saveContext(inputs: Record<string, any>, outputs: Record<string, any>): void {
    const inputStr = inputs[this.inputKey];
    const outputStr = outputs[this.outputKey];

    if (inputStr) {
      this.chatMemory.addUserMessage(inputStr);
    }
    if (outputStr) {
      this.chatMemory.addAIMessage(outputStr);
    }
  }

  clear(): void {
    this.chatMemory.clear();
  }

  private getBuffer(): string {
    const messages = this.chatMemory.getMessages();
    const strings: string[] = [];

    for (const message of messages) {
      let role: string;
      switch (message.type) {
        case 'human':
          role = 'Human';
          break;
        case 'ai':
          role = 'AI';
          break;
        case 'system':
          role = 'System';
          break;
        default:
          role = 'Unknown';
      }
      strings.push(`${role}: ${message.content}`);
    }

    return strings.join('\n');
  }
}

/**
 * Window buffer memory that only keeps the last k interactions
 */
export class ConversationBufferWindowMemory extends ConversationBufferMemory {
  private k: number;

  constructor(config?: {
    k?: number;
    chatMemory?: ChatMessageHistory;
    returnMessages?: boolean;
    inputKey?: string;
    outputKey?: string;
    memoryKey?: string;
  }) {
    super(config);
    this.k = config?.k || 5;
  }

  loadMemoryVariables(values: Record<string, any>): Record<string, any> {
    const messages = this.chatMemory.getMessages();
    const recentMessages = messages.slice(-this.k * 2); // Keep last k exchanges

    if (this.returnMessages) {
      return {
        [this.memoryKey]: recentMessages
      };
    } else {
      return {
        [this.memoryKey]: this.formatMessages(recentMessages)
      };
    }
  }

  private formatMessages(messages: Message[]): string {
    const strings: string[] = [];

    for (const message of messages) {
      let role: string;
      switch (message.type) {
        case 'human':
          role = 'Human';
          break;
        case 'ai':
          role = 'AI';
          break;
        case 'system':
          role = 'System';
          break;
        default:
          role = 'Unknown';
      }
      strings.push(`${role}: ${message.content}`);
    }

    return strings.join('\n');
  }
}

/**
 * Summary memory that maintains a running summary of the conversation
 */
export class ConversationSummaryMemory extends BaseMemory {
  private chatMemory: ChatMessageHistory;
  private summaryMessage: string;
  private llm: any; // We'll type this properly when we create chains
  private prompt: any; // We'll type this properly when we create prompts
  private memoryKey: string;

  constructor(config: {
    llm: any;
    chatMemory?: ChatMessageHistory;
    summaryMessage?: string;
    prompt?: any;
    memoryKey?: string;
  }) {
    super();
    this.llm = config.llm;
    this.chatMemory = config.chatMemory || new ChatMessageHistory();
    this.summaryMessage = config.summaryMessage || '';
    this.prompt = config.prompt;
    this.memoryKey = config.memoryKey || 'history';
  }

  get memoryVariables(): string[] {
    return [this.memoryKey];
  }

  loadMemoryVariables(_values: Record<string, any>): Record<string, any> {
    return {
      [this.memoryKey]: this.summaryMessage
    };
  }

  async saveContext(inputs: Record<string, any>, outputs: Record<string, any>): Promise<void> {
    const inputStr = inputs.input;
    const outputStr = outputs.output;

    // Add to chat history
    if (inputStr) {
      this.chatMemory.addUserMessage(inputStr);
    }
    if (outputStr) {
      this.chatMemory.addAIMessage(outputStr);
    }

    // Update summary
    const messages = this.chatMemory.getMessages();
    const newLines = this.formatMessages(messages.slice(-2)); // Last exchange

    if (this.summaryMessage) {
      // Update existing summary
      const summaryPrompt = `Current summary: ${this.summaryMessage}

New lines of conversation:
${newLines}

New summary:`;
      
      this.summaryMessage = await this.llm.call(summaryPrompt);
    } else {
      // Create initial summary
      const summaryPrompt = `Summarize the following conversation:

${newLines}

Summary:`;
      
      this.summaryMessage = await this.llm.call(summaryPrompt);
    }
  }

  clear(): void {
    this.chatMemory.clear();
    this.summaryMessage = '';
  }

  private formatMessages(messages: Message[]): string {
    const strings: string[] = [];

    for (const message of messages) {
      let role: string;
      switch (message.type) {
        case 'human':
          role = 'Human';
          break;
        case 'ai':
          role = 'AI';
          break;
        default:
          continue;
      }
      strings.push(`${role}: ${message.content}`);
    }

    return strings.join('\n');
  }
}

/**
 * Entity memory that tracks entities mentioned in the conversation
 */
export class EntityMemory extends BaseMemory {
  private entities: Map<string, string> = new Map();
  private llm: any;
  private entityExtractionPrompt: string;
  private entitySummarizationPrompt: string;
  private memoryKey: string;

  constructor(config: {
    llm: any;
    entityExtractionPrompt?: string;
    entitySummarizationPrompt?: string;
    memoryKey?: string;
  }) {
    super();
    this.llm = config.llm;
    this.memoryKey = config.memoryKey || 'entities';
    
    this.entityExtractionPrompt = config.entityExtractionPrompt || 
      `Extract all entities mentioned in the following conversation. 
Return them as a comma-separated list.

Conversation:
{conversation}

Entities:`;

    this.entitySummarizationPrompt = config.entitySummarizationPrompt ||
      `Update the summary of "{entity}" based on the following conversation.

Current summary: {summary}

Conversation:
{conversation}

New summary:`;
  }

  get memoryVariables(): string[] {
    return [this.memoryKey];
  }

  loadMemoryVariables(_values: Record<string, any>): Record<string, any> {
    const entityInfo: string[] = [];
    
    for (const [entity, summary] of this.entities.entries()) {
      entityInfo.push(`${entity}: ${summary}`);
    }

    return {
      [this.memoryKey]: entityInfo.join('\n')
    };
  }

  async saveContext(inputs: Record<string, any>, outputs: Record<string, any>): Promise<void> {
    const inputStr = inputs.input || '';
    const outputStr = outputs.output || '';
    const conversation = `Human: ${inputStr}\nAI: ${outputStr}`;

    // Extract entities
    const extractPrompt = this.entityExtractionPrompt.replace('{conversation}', conversation);
    const entitiesStr = await this.llm.call(extractPrompt);
    const entities = entitiesStr.split(',').map((e: string) => e.trim()).filter(Boolean);

    // Update entity summaries
    for (const entity of entities) {
      const currentSummary = this.entities.get(entity) || 'No information yet.';
      
      const updatePrompt = this.entitySummarizationPrompt
        .replace('{entity}', entity)
        .replace('{summary}', currentSummary)
        .replace('{conversation}', conversation);
      
      const newSummary = await this.llm.call(updatePrompt);
      this.entities.set(entity, newSummary);
    }
  }

  clear(): void {
    this.entities.clear();
  }

  getEntity(entity: string): string | undefined {
    return this.entities.get(entity);
  }

  getAllEntities(): Map<string, string> {
    return new Map(this.entities);
  }
}
