import { config } from 'dotenv';
import { OpenAI } from './llms/openai';
import { PromptTemplate } from './prompts/prompt';
import { LLMChain } from './chains/llm';

// Load environment variables
config();

async function main() {
  try {
    console.log('🚀 Starting Mini-LangChain Example...\n');

    // Initialize OpenAI LLM
    const llm = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY!,
      model: 'gpt-3.5-turbo',
      defaultTemperature: 0.7
    });

    // Create a simple prompt template
    const prompt = PromptTemplate.fromTemplate(
      "What is a good name for a company that makes {product}?"
    );

    // Create an LLM chain
    const chain = new LLMChain({ llm, prompt });

    // Run the chain
    const result = await chain.call({ product: "colorful socks" });
    
    console.log('🎯 Result:', result.text);
    console.log('\n✅ Example completed successfully!');
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run the example
main();