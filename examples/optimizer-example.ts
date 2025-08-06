/**
 * Example: Prompt Optimizer - Token Reduction
 * 
 * This example demonstrates how the Prompt Optimizer can reduce
 * token usage by 30-40% while preserving meaning.
 */

import { config } from 'dotenv';
import { Gemini, PromptOptimizer, OptimizationStrategy } from '../src';

config();

async function main() {
  console.log('🚀 Prompt Optimizer Example - Smart Token Reduction\n');
  
  // Initialize components
  const llm = new Gemini({
    apiKey: process.env.GEMINI_API_KEY!,
    model: 'gemini-1.5-flash'
  });
  
  const optimizer = new PromptOptimizer({
    targetReduction: 40,
    enableSmartCompression: true
  });
  
  // Example 1: Verbose Business Prompt
  console.log('📝 Example 1: Optimizing Verbose Business Requirements\n');
  
  const verbosePrompt = `
    In order to effectively develop a comprehensive solution for our e-commerce platform, 
    we need to implement a sophisticated recommendation system. It is important to note 
    that this system should be able to analyze user behavior patterns, including but not 
    limited to browsing history, purchase history, and user demographics. Due to the fact 
    that personalization is key to modern e-commerce success, the recommendation engine 
    must provide highly relevant product suggestions. For the purpose of improving 
    conversion rates, the system should also take into account seasonal trends, inventory 
    levels, and pricing strategies. Additionally, it is worth mentioning that the 
    implementation should be scalable and capable of handling millions of users.
  `;
  
  console.log('Original prompt:');
  console.log(`Length: ${verbosePrompt.length} characters`);
  console.log(`Estimated tokens: ~${Math.ceil(verbosePrompt.length / 4)}`);
  
  const optimized1 = await optimizer.optimize(verbosePrompt);
  
  console.log('\nOptimized prompt:');
  console.log(`Length: ${optimized1.optimizedPrompt.length} characters`);
  console.log(`Estimated tokens: ~${optimized1.optimizedTokens}`);
  console.log(`Reduction: ${optimized1.reductionPercentage.toFixed(1)}%`);
  console.log(`\nOptimized text: "${optimized1.optimizedPrompt}"`);
  
  // Example 2: Technical Documentation with Redundancy
  console.log('\n\n📝 Example 2: Optimizing Technical Documentation\n');
  
  const technicalPrompt = `
    To configure the database connection, you need to set up the database configuration. 
    The database configuration includes the database host, database port, database name, 
    database username, and database password. Make sure the database is running before 
    connecting to the database. The application will connect to the database using the 
    provided database credentials. If the database connection fails, check the database 
    logs and ensure the database service is active.
  `;
  
  const redundancyOptimizer = new PromptOptimizer({
    strategy: OptimizationStrategy.REDUNDANCY_REMOVAL
  });
  
  const optimized2 = await redundancyOptimizer.optimize(technicalPrompt);
  
  console.log('Original: ' + technicalPrompt.length + ' chars');
  console.log('Optimized: ' + optimized2.optimizedPrompt.length + ' chars');
  console.log('Reduction: ' + optimized2.reductionPercentage.toFixed(1) + '%');
  console.log('\nOptimized: "' + optimized2.optimizedPrompt + '"');
  
  // Example 3: Real-world comparison
  console.log('\n\n📊 Example 3: Cost Savings Demonstration\n');
  
  const analysisPrompt = `
    Please analyze our Q4 sales data comprehensively. I need you to look at all the 
    sales figures from October, November, and December. Compare these figures with Q3 
    and identify any significant trends or patterns. Pay special attention to product 
    categories that showed growth or decline. Also analyze customer segments and their 
    purchasing behavior during this period. Consider seasonal factors that might have 
    influenced sales. Provide insights on top-performing products and underperforming 
    ones. Include recommendations for Q1 strategy based on your analysis.
  `;
  
  console.log('Testing with original prompt...');
  try {
    const originalResult = await llm.generate([
      { type: 'human', content: analysisPrompt }
    ]);
    console.log('✅ Original response received');
  } catch (error) {
    console.log('❌ Error with original:', error);
  }
  
  console.log('\nOptimizing prompt...');
  const optimized3 = await optimizer.optimize(analysisPrompt);
  
  console.log('\nTesting with optimized prompt...');
  try {
    const optimizedResult = await llm.generate([
      { type: 'human', content: optimized3.optimizedPrompt }
    ]);
    console.log('✅ Optimized response received');
  } catch (error) {
    console.log('❌ Error with optimized:', error);
  }
  
  // Calculate savings
  const costPerToken = 0.0005; // Example cost
  const originalCost = optimized3.originalTokens * costPerToken;
  const optimizedCost = optimized3.optimizedTokens * costPerToken;
  const savings = originalCost - optimizedCost;
  
  console.log('\n💰 Cost Analysis:');
  console.log(`Original tokens: ${optimized3.originalTokens} (~$${originalCost.toFixed(4)})`);
  console.log(`Optimized tokens: ${optimized3.optimizedTokens} (~$${optimizedCost.toFixed(4)})`);
  console.log(`Savings per request: $${savings.toFixed(4)} (${optimized3.reductionPercentage.toFixed(1)}%)`);
  console.log(`Projected monthly savings (10k requests): $${(savings * 10000).toFixed(2)}`);
  
  // Example 4: Different optimization strategies
  console.log('\n\n🔧 Example 4: Comparing Optimization Strategies\n');
  
  const sampleText = `
    Machine learning models require extensive training data to achieve optimal performance. 
    The quality of training data directly impacts model accuracy. Data preprocessing is 
    crucial for removing noise and outliers. Feature engineering helps extract meaningful 
    patterns from raw data.
  `;
  
  const strategies = [
    OptimizationStrategy.COMPRESSION,
    OptimizationStrategy.SUMMARIZATION,
    OptimizationStrategy.KEYWORD_EXTRACTION
  ];
  
  for (const strategy of strategies) {
    const strategyOptimizer = new PromptOptimizer({ strategy });
    const result = await strategyOptimizer.optimize(sampleText);
    
    console.log(`\n${strategy}:`);
    console.log(`Reduction: ${result.reductionPercentage.toFixed(1)}%`);
    console.log(`Result: "${result.optimizedPrompt}"`);
  }
  
  console.log('\n\n✨ Benefits of Prompt Optimization:');
  console.log('- 30-40% reduction in API costs');
  console.log('- Faster response times');
  console.log('- Same quality outputs with fewer tokens');
  console.log('- Automatic optimization without manual effort');
}

main().catch(console.error);