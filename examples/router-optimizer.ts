/**
 * Examples demonstrating the Auto-Adaptive LLM Router and Prompt Optimizer
 */

import { config } from 'dotenv';
import {
  LLMRouter,
  RouterConfig,
  TaskType,
  RoutingContext,
  PromptOptimizer,
  OptimizationStrategy,
  createOpenAIFromEnv,
  OpenAI
} from '../src';

// Load environment variables
config();

/**
 * Example 1: Auto-Adaptive LLM Router
 */
async function routerExample() {
  console.log('=== Auto-Adaptive LLM Router Example ===\n');

  // Create different LLM instances
  const gpt4 = createOpenAIFromEnv({ model: 'gpt-4' });
  const gpt35 = createOpenAIFromEnv({ model: 'gpt-3.5-turbo' });
  const geminiFlash = createOpenAIFromEnv({ model: 'gemini-1.5-flash' }); // Mock for demo

  // Configure the router
  const routerConfig: RouterConfig = {
    llms: {
      'gpt-4': {
        llm: gpt4,
        capabilities: ['code', 'analysis', 'reasoning', 'creative'],
        costPerToken: 0.03,
        speedScore: 6,
        qualityScore: 10
      },
      'gpt-3.5-turbo': {
        llm: gpt35,
        capabilities: ['general', 'qa', 'conversation', 'summarization'],
        costPerToken: 0.002,
        speedScore: 9,
        qualityScore: 7
      },
      'gemini-flash': {
        llm: geminiFlash,
        capabilities: ['general', 'translation', 'creative', 'qa'],
        costPerToken: 0.001,
        speedScore: 10,
        qualityScore: 6
      }
    },
    defaultLLM: 'gpt-3.5-turbo',
    enableCostOptimization: true,
    enableLoadBalancing: true
  };

  const router = new LLMRouter(routerConfig);

  // Test 1: Code generation task (should route to GPT-4)
  console.log('Test 1: Code Generation Task');
  const codePrompt = 'Write a Python function to implement binary search algorithm with error handling';
  const codeLLM = await router.route(codePrompt);
  console.log(`Selected LLM: ${codeLLM.llmType}\n`);

  // Test 2: Simple QA task (should route to cheaper model)
  console.log('Test 2: Simple QA Task');
  const qaPrompt = 'What is the capital of France?';
  const qaLLM = await router.route(qaPrompt);
  console.log(`Selected LLM: ${qaLLM.llmType}\n`);

  // Test 3: Creative writing with speed requirement
  console.log('Test 3: Creative Writing with Speed Requirement');
  const creativePrompt = 'Write a short poem about spring';
  const context: RoutingContext = {
    taskType: TaskType.CREATIVE_WRITING,
    requireSpeed: true
  };
  const creativeLLM = await router.route(creativePrompt, context);
  console.log(`Selected LLM: ${creativeLLM.llmType}\n`);

  // Create a routed LLM that automatically selects providers
  console.log('Test 4: Using Routed LLM');
  const routedLLM = router.createRoutedLLM();
  
  const response = await routedLLM.call('Explain quantum computing in simple terms');
  console.log('Response:', response);

  // Show routing statistics
  console.log('\nRouting Statistics:');
  console.log(JSON.stringify(router.getStats(), null, 2));
}

/**
 * Example 2: Built-in Prompt Optimizer
 */
async function optimizerExample() {
  console.log('\n=== Built-in Prompt Optimizer Example ===\n');

  // Create optimizer with custom configuration
  const optimizer = new PromptOptimizer({
    strategies: [
      OptimizationStrategy.REMOVE_REDUNDANCY,
      OptimizationStrategy.REMOVE_FILLER,
      OptimizationStrategy.COMPRESS_INSTRUCTIONS,
      OptimizationStrategy.SIMPLIFY_LANGUAGE
    ],
    targetReduction: 40,
    preserveExamples: true
  });

  // Test 1: Optimize a verbose prompt
  console.log('Test 1: Verbose Prompt Optimization');
  const verbosePrompt = `
    I would like you to please help me with the following task. 
    Can you please write a comprehensive summary of the article about climate change? 
    It is important that you make sure to include all the key points and main ideas. 
    In addition to that, please make sure that the summary is clear and easy to understand.
    Do not forget to mention the causes, effects, and possible solutions.
    Really, it's very important that this summary is quite detailed.
  `;

  const result1 = await optimizer.optimize(verbosePrompt);
  console.log('Original prompt:', verbosePrompt.trim());
  console.log('\nOptimized prompt:', result1.optimizedPrompt);
  console.log(`\nToken reduction: ${result1.reductionPercentage.toFixed(1)}%`);
  console.log('Applied strategies:', result1.appliedStrategies);

  // Test 2: Optimize a prompt with code examples
  console.log('\n\nTest 2: Prompt with Code Examples');
  const codePrompt = `
    Please help me to implement a function that can be used to sort an array.
    
    Here are some examples of what I need:
    
    Example 1:
    Input: [3, 1, 4, 1, 5]
    Output: [1, 1, 3, 4, 5]
    
    Example 2:
    Input: ["banana", "apple", "cherry"]
    Output: ["apple", "banana", "cherry"]
    
    Make sure that the function works for both numbers and strings.
    It should be efficient and handle edge cases properly.
  `;

  const result2 = await optimizer.optimize(codePrompt);
  console.log('Original:', codePrompt.trim());
  console.log('\nOptimized:', result2.optimizedPrompt);
  console.log(`\nToken reduction: ${result2.reductionPercentage.toFixed(1)}%`);

  // Test 3: Get optimization statistics
  console.log('\n\nTest 3: Detailed Optimization Statistics');
  const stats = optimizer.getOptimizationStats(verbosePrompt, result1.optimizedPrompt);
  console.log('Character reduction:', stats.characterReduction + '%');
  console.log('Word reduction:', stats.wordReduction + '%');
  console.log('Estimated cost saving: $', stats.estimatedCostSaving);
}

/**
 * Example 3: Combined Router + Optimizer
 */
async function combinedExample() {
  console.log('\n=== Combined Router + Optimizer Example ===\n');

  // Setup
  const optimizer = new PromptOptimizer();
  const gpt35 = createOpenAIFromEnv({ model: 'gpt-3.5-turbo' });
  const gpt4 = createOpenAIFromEnv({ model: 'gpt-4' });

  const router = new LLMRouter({
    llms: {
      'gpt-4': {
        llm: gpt4,
        capabilities: ['code', 'analysis'],
        costPerToken: 0.03,
        speedScore: 6,
        qualityScore: 10
      },
      'gpt-3.5-turbo': {
        llm: gpt35,
        capabilities: ['general'],
        costPerToken: 0.002,
        speedScore: 9,
        qualityScore: 7
      }
    }
  });

  // Original verbose prompt
  const originalPrompt = `
    I would really like you to help me understand and implement a solution for the following problem.
    Can you please create a Python function that will calculate the factorial of a number?
    It is very important that the function handles edge cases properly, such as negative numbers.
    Please make sure to include proper error handling and documentation.
    In addition to that, please provide some examples of how to use the function.
  `;

  // Step 1: Optimize the prompt
  console.log('Step 1: Optimizing prompt...');
  const optimized = await optimizer.optimize(originalPrompt);
  console.log(`Original tokens: ${optimized.originalTokenCount}`);
  console.log(`Optimized tokens: ${optimized.optimizedTokenCount}`);
  console.log(`Reduction: ${optimized.reductionPercentage.toFixed(1)}%\n`);

  // Step 2: Route to appropriate LLM
  console.log('Step 2: Routing to best LLM...');
  const selectedLLM = await router.route(optimized.optimizedPrompt);
  console.log(`Selected: ${selectedLLM.llmType}\n`);

  // Step 3: Execute with optimized prompt
  console.log('Step 3: Executing optimized prompt...');
  console.log('Optimized prompt:', optimized.optimizedPrompt);
  
  // Calculate cost savings
  const originalCost = optimized.originalTokenCount * 0.002 / 1000; // Assuming GPT-3.5 pricing
  const optimizedCost = optimized.optimizedTokenCount * 0.002 / 1000;
  console.log(`\nCost savings: $${(originalCost - optimizedCost).toFixed(4)}`);
}

async function main() {
  try {
    await routerExample();
    await optimizerExample();
    await combinedExample();
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run examples
if (require.main === module) {
  main();
}
