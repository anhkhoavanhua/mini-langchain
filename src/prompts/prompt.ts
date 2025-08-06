import { PromptTemplate as IPromptTemplate } from '../core/types';

/**
 * A prompt template for a language model.
 * 
 * A prompt template consists of a string template with variables that can be formatted.
 * 
 * Example:
 * ```typescript
 * const template = new PromptTemplate({
 *   template: "Tell me a {adjective} joke about {topic}",
 *   inputVariables: ["adjective", "topic"]
 * });
 * 
 * const prompt = template.format({
 *   adjective: "funny",
 *   topic: "chickens"
 * });
 * // Result: "Tell me a funny joke about chickens"
 * ```
 */
export class PromptTemplate implements IPromptTemplate {
  template: string;
  inputVariables: string[];
  partialVariables: Record<string, any>;

  constructor(config: {
    template: string;
    inputVariables: string[];
    partialVariables?: Record<string, any>;
    skipValidation?: boolean;
  }) {
    this.template = config.template;
    this.inputVariables = config.inputVariables;
    this.partialVariables = config.partialVariables || {};
    
    if (!config.skipValidation) {
      this.validateTemplate();
    }
  }

  /**
   * Validate that all variables in the template are accounted for
   */
  private validateTemplate(): void {
    const templateVars = this.extractVariables(this.template);
    const allInputVars = new Set([
      ...this.inputVariables,
      ...Object.keys(this.partialVariables)
    ]);

    for (const variable of templateVars) {
      if (!allInputVars.has(variable)) {
        throw new Error(
          `Variable "${variable}" found in template but not in inputVariables or partialVariables`
        );
      }
    }
  }

  /**
   * Extract variables from a template string
   */
  private extractVariables(template: string): string[] {
    const regex = /\{([^}]+)\}/g;
    const variables: string[] = [];
    let match;

    while ((match = regex.exec(template)) !== null) {
      variables.push(match[1]);
    }

    return [...new Set(variables)];
  }

  /**
   * Format the prompt with the given values
   */
  format(values: Record<string, any>): string {
    // Merge with partial variables
    const allValues = { ...this.partialVariables, ...values };

    // Check that all required variables are provided
    for (const variable of this.inputVariables) {
      if (!(variable in allValues)) {
        throw new Error(`Missing value for input variable "${variable}"`);
      }
    }

    // Replace variables in template
    let formatted = this.template;
    for (const [key, value] of Object.entries(allValues)) {
      const regex = new RegExp(`\\{${key}\\}`, 'g');
      formatted = formatted.replace(regex, String(value));
    }

    return formatted;
  }

  /**
   * Partial format - create a new template with some variables already filled
   */
  partial(values: Record<string, any>): PromptTemplate {
    const newPartialVariables = { ...this.partialVariables, ...values };
    const newInputVariables = this.inputVariables.filter(
      variable => !(variable in values)
    );

    return new PromptTemplate({
      template: this.template,
      inputVariables: newInputVariables,
      partialVariables: newPartialVariables
    });
  }

  /**
   * Create a prompt template from a string with automatic variable detection
   */
  static fromTemplate(template: string): PromptTemplate {
    // Create a temporary instance just to extract variables
    const tempInstance = new PromptTemplate({
      template,
      inputVariables: [],
      partialVariables: {},
      skipValidation: true // Skip validation during variable extraction
    });
    
    // Extract variables from the template
    const variables = tempInstance.extractVariables(template);

    // Now create the real instance with proper variables
    return new PromptTemplate({
      template,
      inputVariables: variables
    });
  }
}

/**
 * A chat prompt template for conversations
 */
export interface ChatPromptValue {
  messages: Array<{
    role: string;
    content: string;
  }>;
}

export class ChatPromptTemplate {
  private messages: Array<{
    role: string;
    template: PromptTemplate | string;
  }>;

  constructor(messages: Array<[string, string | PromptTemplate]>) {
    this.messages = messages.map(([role, template]) => ({
      role,
      template: typeof template === 'string' 
        ? new PromptTemplate({ template, inputVariables: [] })
        : template
    }));
  }

  /**
   * Format the chat prompt with the given values
   */
  format(values: Record<string, any>): ChatPromptValue {
    const formattedMessages = this.messages.map(({ role, template }) => ({
      role,
      content: typeof template === 'string' 
        ? template 
        : template.format(values)
    }));

    return { messages: formattedMessages };
  }

  /**
   * Create a chat prompt template from messages
   */
  static fromMessages(
    messages: Array<[string, string]>
  ): ChatPromptTemplate {
    const templateMessages = messages.map(([role, template]) => {
      const promptTemplate = PromptTemplate.fromTemplate(template);
      return [role, promptTemplate] as [string, PromptTemplate];
    });

    return new ChatPromptTemplate(templateMessages);
  }
}

/**
 * Common prompt templates
 */
export class PromptTemplates {
  /**
   * A simple question-answering prompt
   */
  static QA = PromptTemplate.fromTemplate(
    `Answer the question based on the context below.

Context: {context}

Question: {question}

Answer:`
  );

  /**
   * A summarization prompt
   */
  static SUMMARIZE = PromptTemplate.fromTemplate(
    `Summarize the following text concisely:

{text}

Summary:`
  );

  /**
   * A chat conversation prompt
   */
  static CHAT = ChatPromptTemplate.fromMessages([
    ['system', 'You are a helpful assistant.'],
    ['human', '{input}']
  ]);

  /**
   * A few-shot learning prompt
   */
  static fewShot(examples: Array<{ input: string; output: string }>, suffix: string): PromptTemplate {
    const exampleStrings = examples.map(
      ex => `Input: ${ex.input}\nOutput: ${ex.output}`
    ).join('\n\n');

    const template = `${exampleStrings}\n\nInput: {input}\nOutput:`;
    
    return PromptTemplate.fromTemplate(template);
  }
}
