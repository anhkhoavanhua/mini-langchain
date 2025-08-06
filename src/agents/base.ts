/**
 * Base agent interface and implementations
 */

import { BaseChatLLM } from '../llms/base';
import { Tool, ToolManager, ToolExecutionResult } from '../tools/base';
import { PromptTemplate } from '../prompts/prompt';

/**
 * Agent configuration
 */
export interface AgentConfig {
  llm: BaseChatLLM;
  tools: Tool[];
  maxIterations?: number;
  verbose?: boolean;
}

/**
 * Agent action representing a tool use
 */
export interface AgentAction {
  tool: string;
  toolInput: string;
  log?: string;
}

/**
 * Agent finish representing final answer
 */
export interface AgentFinish {
  output: string;
  log?: string;
}

/**
 * Agent step result
 */
export type AgentStep = AgentAction | AgentFinish;

/**
 * Check if step is a finish
 */
export function isAgentFinish(step: AgentStep): step is AgentFinish {
  return 'output' in step;
}

/**
 * Agent execution context
 */
export interface AgentExecutionContext {
  input: string;
  steps: Array<{
    action?: AgentAction;
    observation?: string;
    finish?: AgentFinish;
  }>;
  iterations: number;
}

/**
 * Base agent class
 */
export abstract class BaseAgent {
  protected llm: BaseChatLLM;
  protected toolManager: ToolManager;
  protected maxIterations: number;
  protected verbose: boolean;

  constructor(config: AgentConfig) {
    this.llm = config.llm;
    this.toolManager = new ToolManager();
    this.toolManager.registerTools(config.tools);
    this.maxIterations = config.maxIterations || 5;
    this.verbose = config.verbose || false;
  }

  /**
   * Plan the next action or finish
   */
  abstract plan(context: AgentExecutionContext): Promise<AgentStep>;

  /**
   * Execute the agent with given input
   */
  async execute(input: string): Promise<string> {
    const context: AgentExecutionContext = {
      input,
      steps: [],
      iterations: 0
    };

    while (context.iterations < this.maxIterations) {
      context.iterations++;

      if (this.verbose) {
        console.log(`\n=== Iteration ${context.iterations} ===`);
      }

      // Plan next step
      const step = await this.plan(context);

      if (isAgentFinish(step)) {
        // Agent has finished
        context.steps.push({ finish: step });
        if (this.verbose) {
          console.log('Agent finished:', step.output);
        }
        return step.output;
      }

      // Execute action
      const action = step as AgentAction;
      context.steps.push({ action });

      if (this.verbose) {
        console.log(`Executing tool: ${action.tool}`);
        console.log(`Input: ${action.toolInput}`);
      }

      // Execute tool
      const result = await this.toolManager.executeTool(
        action.tool,
        action.toolInput
      );

      if (result.error) {
        const observation = `Error: ${result.error}`;
        context.steps[context.steps.length - 1].observation = observation;
        if (this.verbose) {
          console.log('Observation:', observation);
        }
      } else {
        context.steps[context.steps.length - 1].observation = result.output;
        if (this.verbose) {
          console.log('Observation:', result.output);
        }
      }
    }

    // Max iterations reached
    return `Agent stopped after ${this.maxIterations} iterations without reaching a conclusion.`;
  }

  /**
   * Get available tools formatted for prompt
   */
  protected getToolsDescription(): string {
    return this.toolManager.formatToolsForPrompt();
  }

  /**
   * Format execution history for prompt
   */
  protected formatHistory(context: AgentExecutionContext): string {
    return context.steps
      .map(step => {
        if (step.action && step.observation !== undefined) {
          return `Action: ${step.action.tool}\nAction Input: ${step.action.toolInput}\nObservation: ${step.observation}`;
        }
        if (step.finish) {
          return `Final Answer: ${step.finish.output}`;
        }
        return '';
      })
      .filter(s => s)
      .join('\n\n');
  }
}

/**
 * Simple agent executor for running agents
 */
export class AgentExecutor {
  private agent: BaseAgent;

  constructor(agent: BaseAgent) {
    this.agent = agent;
  }

  /**
   * Run the agent with given input
   */
  async run(input: string): Promise<string> {
    return this.agent.execute(input);
  }

  /**
   * Run with multiple inputs
   */
  async runBatch(inputs: string[]): Promise<string[]> {
    return Promise.all(inputs.map(input => this.run(input)));
  }
}