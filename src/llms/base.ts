import { 
  Message, 
  AIMessage,
  LLMResult, 
  LLMCallOptions, 
  BaseCallbackHandler,
  GenerationChunk 
} from '../core/types';

/**
 * Abstract base class for all LLM implementations
 */
export abstract class BaseLLM {
  protected callbacks: BaseCallbackHandler[] = [];
  protected verbose: boolean = false;

  constructor(config?: { callbacks?: BaseCallbackHandler[]; verbose?: boolean }) {
    if (config?.callbacks) {
      this.callbacks = config.callbacks;
    }
    if (config?.verbose !== undefined) {
      this.verbose = config.verbose;
    }
  }

  /**
   * Generate a response from the LLM
   */
  abstract generate(
    messages: Message[],
    options?: LLMCallOptions
  ): Promise<LLMResult>;

  /**
   * Stream a response from the LLM
   */
  abstract stream(
    messages: Message[],
    options?: LLMCallOptions
  ): AsyncGenerator<GenerationChunk>;

  /**
   * Call the LLM with a simple string prompt
   */
  async call(prompt: string, options?: LLMCallOptions): Promise<string> {
    const messages: Message[] = [{ type: 'human', content: prompt }];
    const result = await this.generate(messages, options);
    return result.text;
  }

  /**
   * Predict the next message in a conversation
   */
  async predict(messages: Message[], options?: LLMCallOptions): Promise<AIMessage> {
    const result = await this.generate(messages, options);
    return {
      type: 'ai',
      content: result.text,
      additionalKwargs: result.llmOutput
    };
  }

  /**
   * Add a callback handler
   */
  addCallback(callback: BaseCallbackHandler): void {
    this.callbacks.push(callback);
  }

  /**
   * Remove a callback handler
   */
  removeCallback(callback: BaseCallbackHandler): void {
    const index = this.callbacks.indexOf(callback);
    if (index > -1) {
      this.callbacks.splice(index, 1);
    }
  }

  /**
   * Handle LLM start callbacks
   */
  protected async handleLLMStart(prompts: string[]): Promise<void> {
    for (const callback of this.callbacks) {
      if (callback.handleLLMStart) {
        await callback.handleLLMStart(this.constructor.name, prompts);
      }
    }
  }

  /**
   * Handle LLM end callbacks
   */
  protected async handleLLMEnd(output: LLMResult): Promise<void> {
    for (const callback of this.callbacks) {
      if (callback.handleLLMEnd) {
        await callback.handleLLMEnd(output);
      }
    }
  }

  /**
   * Handle LLM error callbacks
   */
  protected async handleLLMError(error: Error): Promise<void> {
    for (const callback of this.callbacks) {
      if (callback.handleLLMError) {
        await callback.handleLLMError(error);
      }
    }
  }

  /**
   * Get the identifying parameters of the LLM
   */
  abstract get identifyingParams(): Record<string, any>;

  /**
   * Get the type of LLM
   */
  abstract get llmType(): string;
}

/**
 * Base class for chat-based LLMs
 */
export abstract class BaseChatLLM extends BaseLLM {
  /**
   * Convert messages to the format expected by the LLM
   */
  protected abstract formatMessages(messages: Message[]): any;

  /**
   * Default temperature for the model
   */
  protected defaultTemperature: number = 0.7;

  /**
   * Default max tokens for the model
   */
  protected defaultMaxTokens: number = 1000;

  /**
   * Get default options
   */
  protected getDefaultOptions(): LLMCallOptions {
    return {
      temperature: this.defaultTemperature,
      maxTokens: this.defaultMaxTokens
    };
  }

  /**
   * Merge options with defaults
   */
  protected mergeOptions(options?: LLMCallOptions): LLMCallOptions {
    return {
      ...this.getDefaultOptions(),
      ...options
    };
  }
}
