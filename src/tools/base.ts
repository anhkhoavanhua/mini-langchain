/**
 * Base tool interface and implementations
 */

/**
 * Tool interface that agents can use
 */
export interface Tool {
  name: string;
  description: string;
  
  /**
   * Execute the tool with given input
   */
  execute(input: string): Promise<string>;
  
  /**
   * Optional schema for structured input
   */
  inputSchema?: Record<string, any>;
}

/**
 * Base class for tools
 */
export abstract class BaseTool implements Tool {
  abstract name: string;
  abstract description: string;
  
  abstract execute(input: string): Promise<string>;
  
  /**
   * Format the tool for prompt inclusion
   */
  formatForPrompt(): string {
    return `${this.name}: ${this.description}`;
  }
}

/**
 * Tool execution result
 */
export interface ToolExecutionResult {
  tool: string;
  input: string;
  output: string;
  error?: string;
  executionTime?: number;
}

/**
 * Tool manager for agent use
 */
export class ToolManager {
  private tools: Map<string, Tool> = new Map();
  
  /**
   * Register a tool
   */
  registerTool(tool: Tool): void {
    this.tools.set(tool.name.toLowerCase(), tool);
  }
  
  /**
   * Register multiple tools
   */
  registerTools(tools: Tool[]): void {
    tools.forEach(tool => this.registerTool(tool));
  }
  
  /**
   * Get a tool by name
   */
  getTool(name: string): Tool | undefined {
    return this.tools.get(name.toLowerCase());
  }
  
  /**
   * Get all available tools
   */
  getAllTools(): Tool[] {
    return Array.from(this.tools.values());
  }
  
  /**
   * Execute a tool
   */
  async executeTool(toolName: string, input: string): Promise<ToolExecutionResult> {
    const startTime = Date.now();
    const tool = this.getTool(toolName);
    
    if (!tool) {
      return {
        tool: toolName,
        input,
        output: '',
        error: `Tool "${toolName}" not found`
      };
    }
    
    try {
      const output = await tool.execute(input);
      return {
        tool: toolName,
        input,
        output,
        executionTime: Date.now() - startTime
      };
    } catch (error) {
      return {
        tool: toolName,
        input,
        output: '',
        error: error instanceof Error ? error.message : String(error),
        executionTime: Date.now() - startTime
      };
    }
  }
  
  /**
   * Format all tools for prompt
   */
  formatToolsForPrompt(): string {
    const tools = this.getAllTools();
    if (tools.length === 0) return 'No tools available.';
    
    return tools
      .map(tool => {
        // Use formatForPrompt if available (BaseTool), otherwise fallback to name and description
        if ('formatForPrompt' in tool && typeof tool.formatForPrompt === 'function') {
          return `- ${tool.formatForPrompt()}`;
        }
        return `- ${tool.name}: ${tool.description}`;
      })
      .join('\n');
  }
}