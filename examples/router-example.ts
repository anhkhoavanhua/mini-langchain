/**
 * Example: LLM Router - Automatic LLM Selection
 * 
 * This example demonstrates how the LLM Router automatically selects
 * the best LLM for different tasks based on capabilities and cost.
 */

import { config } from 'dotenv';
import { OpenAI, Gemini, LLMRouter } from '../src';

config();

async function main() {
  console.log('🚀 LLM Router Example - Smart Model Selection\n');
  
  // Initialize LLMs
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY!,
    model: 'gpt-3.5-turbo'
  });
  
  const gemini = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });
  
  // Configure the router
  const router = new LLMRouter({
    llms: {
      'gpt-3.5-turbo': {
        llm: openai,
        capabilities: ['code', 'programming', 'analysis', 'reasoning', 'general'],
        costPerToken: 0.002,
        speedScore: 8,
        qualityScore: 8
      },
      'gemini-1.5-flash': {
        llm: gemini,
        capabilities: ['creative', 'writing', 'translation', 'summarization', 'general', 'qa'],
        costPerToken: 0.0005, // 4x cheaper!
        speedScore: 9,
        qualityScore: 7
      }
    },
    enableCostOptimization: true
  });
  
  // Create a routed LLM that automatically selects the best model
  const smartLLM = router.createRoutedLLM();
  
  // Test different types of tasks
  const tasks = [
    {
      type: '💻 Code Generation',
      prompt: 'Write a Python function to find the longest common subsequence of two strings'
    },
    {
      type: '✍️ Creative Writing',
      prompt: 'Write a haiku about artificial intelligence'
    },
    {
      type: '🌍 Translation',
      prompt: 'Translate "The future is now" to French, Spanish, and Japanese'
    },
    {
      type: '❓ Simple Q&A',
      prompt: 'What is the boiling point of water?'
    },
    {
      type: '🧮 Complex Analysis',
      prompt: 'Analyze the time complexity of merge sort and explain why it\'s O(n log n)'
    }
  ];
  
  console.log('The router will automatically select the best LLM for each task:\n');
  
  for (const task of tasks) {
    console.log(`\n${task.type}`);
    console.log(`Question: "${task.prompt}"`);
    
    try {
      const result = await smartLLM.generate([
        { type: 'human', content: task.prompt }
      ]);
      
      // The router selected the best LLM automatically!
      console.log(`Answer: ${result.text.substring(0, 200)}...`);
      
      // In a real implementation, you'd have access to which LLM was selected
      // This demonstrates the automatic selection working behind the scenes
    } catch (error: any) {
      console.log(`Error: ${error.message}`);
    }
  }
  
  // Show routing statistics
  console.log('\n📊 Routing Statistics:');
  const stats = router.getStats();
  console.log(JSON.stringify(stats, null, 2));
  
  console.log('\n💡 Benefits:');
  console.log('- Automatic model selection based on task type');
  console.log('- Cost optimization (using cheaper models when appropriate)');
  console.log('- Load balancing between providers');
  console.log('- Fallback handling if one provider fails');
}

main().catch(console.error);