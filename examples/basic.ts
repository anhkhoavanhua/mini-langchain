/**
 * Basic example of using the Mini-LangChain framework
 */

import { 
  OpenAI, 
  PromptTemplate, 
  LLMChain,
  ConversationChain,
  ConversationBufferMemory,
  createOpenAIFromEnv
} from '../src';

async function basicExample() {
  console.log('=== Basic LLM Usage ===\n');

  // Initialize the LLM
  const llm = createOpenAIFromEnv({
    model: 'gpt-3.5-turbo',
    defaultTemperature: 0.7
  });

  // Simple call
  const response = await llm.call('What is the capital of France?');
  console.log('Response:', response);
}

async function promptTemplateExample() {
  console.log('\n=== Prompt Template Example ===\n');

  const llm = createOpenAIFromEnv();

  // Create a prompt template
  const prompt = new PromptTemplate({
    template: 'Tell me a {adjective} joke about {topic}',
    inputVariables: ['adjective', 'topic']
  });

  // Create an LLM chain
  const chain = new LLMChain({ llm, prompt });

  // Run the chain
  const result = await chain.invoke({
    adjective: 'funny',
    topic: 'programming'
  });

  console.log('Joke:', result.text);
}

async function conversationExample() {
  console.log('\n=== Conversation with Memory ===\n');

  const llm = createOpenAIFromEnv();

  // Create memory
  const memory = new ConversationBufferMemory();

  // Create a conversation chain
  const conversation = new ConversationChain({
    llm,
    memory
  });

  // Have a conversation
  const response1 = await conversation.invoke({
    input: "Hi! My name is Alice and I love hiking."
  });
  console.log('AI:', response1.text);

  const response2 = await conversation.invoke({
    input: "What's my name and what do I like to do?"
  });
  console.log('AI:', response2.text);
}

async function streamingExample() {
  console.log('\n=== Streaming Example ===\n');

  const llm = createOpenAIFromEnv();

  const prompt = PromptTemplate.fromTemplate(
    'Write a short story about {topic} in 3 sentences.'
  );

  const chain = new LLMChain({ llm, prompt });

  console.log('Streaming response:');
  for await (const chunk of chain.streamResponse({ topic: 'a magical forest' })) {
    process.stdout.write(chunk);
  }
  console.log('\n');
}

async function main() {
  try {
    await basicExample();
    await promptTemplateExample();
    await conversationExample();
    await streamingExample();
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run the examples
if (require.main === module) {
  main();
}
