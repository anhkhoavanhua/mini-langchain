/**
 * Simple tests for Router and Optimizer
 */

import { 
  LLMRouter,
  PromptOptimizer,
  OptimizationStrategy 
} from '../src';

// Mock LLM for testing
class MockLLM {
  constructor(public name: string) {}
  
  async generate() {
    return { text: `Response from ${this.name}` };
  }
  
  async *stream() {
    yield { text: `Streaming from ${this.name}` };
  }
  
  get llmType() { return this.name; }
  get identifyingParams() { return { name: this.name }; }
}

async function testRouter() {
  console.log('=== Testing LLM Router ===\n');

  const router = new LLMRouter({
    llms: {
      'powerful': {
        llm: new MockLLM('powerful') as any,
        capabilities: ['code', 'analysis'],
        costPerToken: 0.03,
        speedScore: 5,
        qualityScore: 9
      },
      'fast': {
        llm: new MockLLM('fast') as any,
        capabilities: ['general', 'qa'],
        costPerToken: 0.001,
        speedScore: 10,
        qualityScore: 6
      }
    }
  });

  // Test routing
  const tests = [
    'Write a complex sorting algorithm',
    'What is 2+2?',
    'Analyze this code for security vulnerabilities'
  ];

  for (const prompt of tests) {
    const llm = await router.route(prompt);
    console.log(`Prompt: "${prompt}"`);
    console.log(`Routed to: ${llm.llmType}\n`);
  }
}

async function testOptimizer() {
  console.log('=== Testing Prompt Optimizer ===\n');

  const optimizer = new PromptOptimizer({
    strategies: [
      OptimizationStrategy.REMOVE_REDUNDANCY,
      OptimizationStrategy.REMOVE_FILLER,
      OptimizationStrategy.COMPRESS_INSTRUCTIONS
    ]
  });

  const testPrompts = [
    {
      name: 'Redundant prompt',
      text: 'Please please help me to understand how to implement implement a binary search algorithm'
    },
    {
      name: 'Verbose instructions',
      text: 'I would like you to please make sure to write a function that can be used to sort an array of numbers in ascending order'
    },
    {
      name: 'Filler words',
      text: 'Can you really help me understand basically how the very complex algorithm actually works?'
    }
  ];

  for (const test of testPrompts) {
    console.log(`\nTest: ${test.name}`);
    console.log(`Original: "${test.text}"`);
    
    const result = await optimizer.optimize(test.text);
    console.log(`Optimized: "${result.optimizedPrompt}"`);
    console.log(`Reduction: ${result.reductionPercentage.toFixed(1)}%`);
  }

  // Test statistics
  console.log('\n\nOptimization Statistics Example:');
  const longPrompt = testPrompts[1].text;
  const optimized = await optimizer.optimize(longPrompt);
  const stats = optimizer.getOptimizationStats(longPrompt, optimized.optimizedPrompt);
  
  console.log('Character reduction:', stats.characterReduction + '%');
  console.log('Word reduction:', stats.wordReduction + '%');
  console.log('Estimated cost saving:', '$' + stats.estimatedCostSaving);
}

async function main() {
  try {
    await testRouter();
    await testOptimizer();
    console.log('\n✅ All tests completed successfully!');
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

if (require.main === module) {
  main();
}
