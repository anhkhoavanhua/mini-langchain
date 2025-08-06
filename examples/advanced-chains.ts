/**
 * Advanced chain examples
 */

import {
  OpenAI,
  PromptTemplate,
  LLMChain,
  SimpleSequentialChain,
  SequentialChain,
  ConversationBufferWindowMemory,
  createOpenAIFromEnv
} from '../src';

async function simpleSequentialChainExample() {
  console.log('=== Simple Sequential Chain ===\n');

  const llm = createOpenAIFromEnv();

  // First chain: Generate a company name
  const namePrompt = PromptTemplate.fromTemplate(
    'Generate a creative company name for a business that makes {product}.'
  );
  const nameChain = new LLMChain({
    llm,
    prompt: namePrompt,
    outputKey: 'company_name'
  });

  // Second chain: Generate a slogan
  const sloganPrompt = PromptTemplate.fromTemplate(
    'Generate a catchy slogan for a company called {input}.'
  );
  const sloganChain = new LLMChain({
    llm,
    prompt: sloganPrompt,
    outputKey: 'slogan'
  });

  // Combine into a sequential chain
  const overallChain = new SimpleSequentialChain({
    chains: [nameChain, sloganChain],
    verbose: true
  });

  const result = await overallChain.invoke({
    input: 'eco-friendly water bottles'
  });

  console.log('Final Result:', result.output);
}

async function complexSequentialChainExample() {
  console.log('\n=== Complex Sequential Chain ===\n');

  const llm = createOpenAIFromEnv();

  // Chain 1: Analyze the topic
  const analysisPrompt = PromptTemplate.fromTemplate(
    'Analyze the following topic and identify 3 key aspects: {topic}'
  );
  const analysisChain = new LLMChain({
    llm,
    prompt: analysisPrompt,
    outputKey: 'analysis'
  });

  // Chain 2: Generate title based on analysis
  const titlePrompt = PromptTemplate.fromTemplate(
    'Based on this analysis: {analysis}\nGenerate a compelling article title about {topic}'
  );
  const titleChain = new LLMChain({
    llm,
    prompt: titlePrompt,
    outputKey: 'title'
  });

  // Chain 3: Write introduction
  const introPrompt = PromptTemplate.fromTemplate(
    'Write an engaging introduction for an article titled "{title}" about {topic}.\nAnalysis: {analysis}'
  );
  const introChain = new LLMChain({
    llm,
    prompt: introPrompt,
    outputKey: 'introduction'
  });

  // Create a sequential chain with multiple inputs/outputs
  const articleChain = new SequentialChain({
    chains: [analysisChain, titleChain, introChain],
    inputVariables: ['topic'],
    outputVariables: ['title', 'introduction'],
    verbose: true
  });

  const result = await articleChain.invoke({
    topic: 'The impact of AI on creative writing'
  });

  console.log('Title:', result.title);
  console.log('\nIntroduction:', result.introduction);
}

async function chainWithMemoryExample() {
  console.log('\n=== Chain with Window Memory ===\n');

  const llm = createOpenAIFromEnv();

  // Create memory that only keeps last 2 exchanges
  const memory = new ConversationBufferWindowMemory({
    k: 2,
    returnMessages: false
  });

  // Create a custom prompt that uses memory
  const prompt = PromptTemplate.fromTemplate(
    `You are a helpful assistant. Here is the recent conversation history:
{history}

Human: {input}
Assistant:`
  );

  const chain = new LLMChain({
    llm,
    prompt,
    memory
  });

  // Have a conversation
  console.log('User: Tell me about Paris');
  const response1 = await chain.invoke({ input: 'Tell me about Paris' });
  console.log('Assistant:', response1.text);

  console.log('\nUser: What are some famous landmarks there?');
  const response2 = await chain.invoke({ input: 'What are some famous landmarks there?' });
  console.log('Assistant:', response2.text);

  console.log('\nUser: How about London?');
  const response3 = await chain.invoke({ input: 'How about London?' });
  console.log('Assistant:', response3.text);

  console.log('\nUser: What did I first ask about?');
  const response4 = await chain.invoke({ input: 'What did I first ask about?' });
  console.log('Assistant:', response4.text);
  console.log('(Note: The assistant might not remember Paris due to window memory limit)')
}

async function parallelChainsExample() {
  console.log('\n=== Parallel Chains Example ===\n');

  const llm = createOpenAIFromEnv();

  // Create multiple chains that can run in parallel
  const summaryChain = LLMChain.fromLLM(
    llm,
    'Summarize this text in one sentence: {text}'
  );

  const sentimentChain = LLMChain.fromLLM(
    llm,
    'Analyze the sentiment of this text (positive/negative/neutral): {text}'
  );

  const keywordsChain = LLMChain.fromLLM(
    llm,
    'Extract 3 key words from this text: {text}'
  );

  const text = `The new product launch was incredibly successful. 
    Customers are thrilled with the innovative features and competitive pricing. 
    Sales exceeded projections by 150% in the first week.`;

  // Run chains in parallel
  const [summary, sentiment, keywords] = await Promise.all([
    summaryChain.invoke({ text }),
    sentimentChain.invoke({ text }),
    keywordsChain.invoke({ text })
  ]);

  console.log('Original Text:', text);
  console.log('\nSummary:', summary.text);
  console.log('Sentiment:', sentiment.text);
  console.log('Keywords:', keywords.text);
}

async function main() {
  try {
    await simpleSequentialChainExample();
    await complexSequentialChainExample();
    await chainWithMemoryExample();
    await parallelChainsExample();
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run the examples
if (require.main === module) {
  main();
}