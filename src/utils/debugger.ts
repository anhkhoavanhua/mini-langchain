/**
 * Built-in debugging and development tools
 */

import { ChainValues, Message } from '../core/types';
import { BaseChain } from '../chains/base';
import { BaseLLM } from '../llms/base';

/**
 * Debug log entry
 */
interface DebugLog {
  type: string;
  chainName?: string;
  provider?: string;
  inputs?: any;
  outputs?: any;
  duration?: number;
  timestamp: Date;
  error?: string;
}

/**
 * LLM call tracking
 */
interface LLMCall {
  provider: string;
  messages: Message[];
  startTime: Date;
  endTime?: Date;
  duration?: number;
  tokenCount?: number;
  cost?: number;
  success: boolean;
  error?: string;
  response?: any;
}

/**
 * Chain debugger for development
 */
export class ChainDebugger {
  private logs: DebugLog[] = [];
  private breakpoints: Set<string> = new Set();

  /**
   * Wrap a chain with debugging capabilities
   */
  wrap(chain: BaseChain): BaseChain {
    const debugChain = Object.create(chain);
    const originalCall = chain.call.bind(chain);

    debugChain.call = async (inputs: ChainValues) => {
      const startTime = Date.now();
      const chainName = chain.constructor.name;

      this.log({
        type: 'chain-start',
        chainName,
        inputs,
        timestamp: new Date()
      });

      // Check breakpoint
      if (this.breakpoints.has(chainName)) {
        await this.pause(chainName, inputs);
      }

      try {
        const result = await originalCall(inputs);
        
        this.log({
          type: 'chain-end',
          chainName,
          outputs: result,
          duration: Date.now() - startTime,
          timestamp: new Date()
        });

        return result;
      } catch (error) {
        this.log({
          type: 'chain-error',
          chainName,
          error: (error as Error).message || String(error),
          timestamp: new Date()
        });
        throw error;
      }
    };

    return debugChain;
  }

  /**
   * Set a breakpoint on a chain
   */
  setBreakpoint(chainName: string): void {
    this.breakpoints.add(chainName);
  }

  /**
   * Remove a breakpoint
   */
  removeBreakpoint(chainName: string): void {
    this.breakpoints.delete(chainName);
  }

  /**
   * Pause execution at breakpoint
   */
  private async pause(chainName: string, inputs: ChainValues): Promise<void> {
    console.log(`\n🔴 Breakpoint hit in ${chainName}`);
    console.log('Inputs:', JSON.stringify(inputs, null, 2));
    console.log('\nPress Enter to continue...');
    
    // Wait for user input in Node.js environment
    if (typeof process !== 'undefined' && process.stdin) {
      await new Promise(resolve => {
        process.stdin.once('data', resolve);
      });
    }
  }

  /**
   * Log debug information
   */
  private log(entry: DebugLog): void {
    this.logs.push(entry);
    
    if (process.env.DEBUG === 'true') {
      this.printLog(entry);
    }
  }

  /**
   * Print formatted log
   */
  private printLog(entry: DebugLog): void {
    const timestamp = entry.timestamp.toISOString();
    
    switch (entry.type) {
      case 'chain-start':
        console.log(`[${timestamp}] 🔵 ${entry.chainName} started`);
        console.log(`  Inputs: ${JSON.stringify(entry.inputs)}`);
        break;
      case 'chain-end':
        console.log(`[${timestamp}] 🟢 ${entry.chainName} completed (${entry.duration}ms)`);
        console.log(`  Outputs: ${JSON.stringify(entry.outputs)}`);
        break;
      case 'chain-error':
        console.log(`[${timestamp}] 🔴 ${entry.chainName} failed`);
        console.log(`  Error: ${entry.error}`);
        break;
    }
  }

  /**
   * Get all logs
   */
  getLogs(): DebugLog[] {
    return this.logs;
  }

  /**
   * Clear logs
   */
  clearLogs(): void {
    this.logs = [];
  }

  /**
   * Export logs to file
   */
  exportLogs(filepath: string): void {
    const fs = require('fs');
    fs.writeFileSync(filepath, JSON.stringify(this.logs, null, 2));
  }
}

/**
 * LLM call inspector
 */
export class LLMInspector {
  private callHistory: LLMCall[] = [];

  /**
   * Wrap an LLM with inspection capabilities
   */
  wrap(llm: BaseLLM): BaseLLM {
    const inspectedLLM = Object.create(llm);
    const originalGenerate = llm.generate.bind(llm);

    inspectedLLM.generate = async (messages: Message[], options?: any) => {
      const startTime = Date.now();
      
      const call: LLMCall = {
        provider: llm.constructor.name,
        messages,
        startTime: new Date(),
        success: false,
        tokenCount: this.estimateTokens(messages)
      };

      try {
        const result = await originalGenerate(messages, options);
        
        call.response = result;
        call.duration = Date.now() - startTime;
        call.success = true;

        this.callHistory.push(call);
        this.printCall(call);

        return result;
      } catch (error) {
        call.error = (error as Error).message || String(error);
        call.success = false;
        call.duration = Date.now() - startTime;

        this.callHistory.push(call);
        this.printCall(call);

        throw error;
      }
    };

    return inspectedLLM;
  }

  /**
   * Estimate token count (simple approximation)
   */
  private estimateTokens(messages: Message[]): number {
    const text = messages.map(m => m.content).join(' ');
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  /**
   * Print LLM call details
   */
  private printCall(call: LLMCall): void {
    if (process.env.DEBUG_LLM === 'true') {
      console.log('\n=== LLM Call ===');
      console.log(`Provider: ${call.provider}`);
      console.log(`Start: ${call.startTime.toISOString()}`);
      console.log(`Duration: ${call.duration}ms`);
      console.log(`Success: ${call.success}`);
      if (call.error) {
        console.log(`Error: ${call.error}`);
      }
      console.log('================\n');
    }
  }
}