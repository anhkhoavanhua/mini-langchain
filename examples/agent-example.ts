/**
 * Example demonstrating ReAct Agent with various tools
 */

import { config } from 'dotenv';
import { createReActAgent, AgentExecutor } from '../src/agents';
import { 
  CalculatorTool, 
  AdvancedCalculatorTool,
  SearchTool,
  DateTimeTool,
  WeatherTool
} from '../src/tools';
import { OpenAI } from '../src/llms/openai';
import { Gemini } from '../src/llms/gemini';

// Load environment variables
config();

/**
 * Example 1: Basic ReAct agent with calculator
 */
async function basicAgentExample() {
  console.log('=== Example 1: Basic ReAct Agent with Calculator ===\n');

  // Create LLM (using Gemini for cost-effectiveness)
  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });

  // Create agent with calculator tool
  const agent = createReActAgent({
    llm,
    tools: [new CalculatorTool()],
    verbose: true
  });

  const executor = new AgentExecutor(agent);

  // Test calculation
  const result = await executor.run(
    "What is 25 * 4 + 10? Then divide the result by 2."
  );

  console.log('\nFinal result:', result);
}

/**
 * Example 2: Multi-tool agent
 */
async function multiToolAgentExample() {
  console.log('\n\n=== Example 2: Multi-Tool Agent ===\n');

  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });

  // Create agent with multiple tools
  const agent = createReActAgent({
    llm,
    tools: [
      new SearchTool(),
      new DateTimeTool(),
      new WeatherTool(),
      new CalculatorTool()
    ],
    verbose: true
  });

  const executor = new AgentExecutor(agent);

  // Complex query requiring multiple tools
  const result = await executor.run(
    "What's the weather in London? Also, what time is it there right now?"
  );

  console.log('\nFinal result:', result);
}

/**
 * Example 3: Research agent
 */
async function researchAgentExample() {
  console.log('\n\n=== Example 3: Research Agent ===\n');

  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });

  const agent = createReActAgent({
    llm,
    tools: [
      new SearchTool(),
      new CalculatorTool()
    ],
    verbose: false // Less verbose for cleaner output
  });

  const executor = new AgentExecutor(agent);

  const result = await executor.run(
    "Search for information about Python programming and TypeScript benefits. Compare them briefly."
  );

  console.log('Research result:', result);
}

/**
 * Example 4: Math problem solver
 */
async function mathAgentExample() {
  console.log('\n\n=== Example 4: Math Problem Solver ===\n');

  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });

  const agent = createReActAgent({
    llm,
    tools: [
      new CalculatorTool(),
      new AdvancedCalculatorTool()
    ],
    verbose: true
  });

  const executor = new AgentExecutor(agent);

  const result = await executor.run(
    "Calculate the square root of 144, then find the sine of 30 degrees (convert to radians first). Finally, add these two results."
  );

  console.log('\nFinal result:', result);
}

/**
 * Example 5: Batch processing
 */
async function batchProcessingExample() {
  console.log('\n\n=== Example 5: Batch Processing ===\n');

  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });

  const agent = createReActAgent({
    llm,
    tools: [
      new CalculatorTool(),
      new SearchTool()
    ],
    verbose: false
  });

  const executor = new AgentExecutor(agent);

  const questions = [
    "What is 15% of 200?",
    "What is the capital of France?",
    "Calculate 2^8"
  ];

  console.log('Processing multiple questions...\n');
  
  const results = await executor.runBatch(questions);
  
  questions.forEach((q, i) => {
    console.log(`Q: ${q}`);
    console.log(`A: ${results[i]}\n`);
  });
}

/**
 * Example 6: Error handling
 */
async function errorHandlingExample() {
  console.log('\n\n=== Example 6: Error Handling ===\n');

  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });

  const agent = createReActAgent({
    llm,
    tools: [new CalculatorTool()],
    maxIterations: 3, // Limit iterations
    verbose: true
  });

  const executor = new AgentExecutor(agent);

  try {
    // This might fail or hit iteration limit
    const result = await executor.run(
      "Use a tool that doesn't exist to solve this problem"
    );
    console.log('Result:', result);
  } catch (error) {
    console.error('Error occurred:', error);
  }
}

/**
 * Main function to run all examples
 */
async function main() {
  try {
    await basicAgentExample();
    await multiToolAgentExample();
    await researchAgentExample();
    await mathAgentExample();
    await batchProcessingExample();
    await errorHandlingExample();
    
    console.log('\n✅ All agent examples completed!');
  } catch (error) {
    console.error('❌ Error in examples:', error);
  }
}

// Run examples
if (require.main === module) {
  main();
}