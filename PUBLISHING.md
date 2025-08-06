# Publishing to NPM

This guide explains how to publish the mini-langchain package to npm.

## Prerequisites

1. Create an npm account at https://www.npmjs.com/signup
2. Login to npm CLI:
   ```bash
   npm login
   ```

## Publishing Steps

### 1. Clean and Build
```bash
npm run clean
npm run build
```

### 2. Test the Package Locally
```bash
# Create a package locally
npm pack

# This creates a file like: jackhua-mini-langchain-0.1.0.tgz
# Test it in another project:
cd /path/to/test/project
npm install /path/to/mini-langchain/jackhua-mini-langchain-0.1.0.tgz
```

### 3. Update Version (if needed)
```bash
# Patch version (0.1.0 -> 0.1.1)
npm version patch

# Minor version (0.1.0 -> 0.2.0)
npm version minor

# Major version (0.1.0 -> 1.0.0)
npm version major
```

### 4. Publish to NPM
```bash
# Dry run (see what will be published)
npm publish --dry-run

# Publish to npm
npm publish --access public
```

Note: Since this is a scoped package (@jackhua/mini-langchain), you need `--access public` for the first publish.

## After Publishing

Users can install your package:
```bash
npm install @jackhua/mini-langchain
```

## Usage Example

```typescript
import { 
  Gemini, 
  PromptTemplate, 
  LLMChain,
  ReActAgent,
  CalculatorTool,
  SearchTool 
} from '@jackhua/mini-langchain';

// Use the low-cost Gemini model
const llm = new Gemini({
  apiKey: process.env.GEMINI_API_KEY!
});

// Create a simple chain
const prompt = PromptTemplate.fromTemplate(
  'Tell me a {adjective} joke about {topic}'
);
const chain = new LLMChain({ llm, prompt });

// Or create an agent with tools
const agent = new ReActAgent({
  llm,
  tools: [new CalculatorTool(), new SearchTool()]
});
```

## Package Features

- 🎯 **Auto-Adaptive LLM Router**: Automatically selects the cheapest capable LLM
- 📊 **Built-in Prompt Optimizer**: Reduces tokens by 30-40%
- 🛠️ **Agents & Tools**: ReAct agents that can use tools
- 💰 **Cost Savings**: 50-70% reduction in LLM costs
- 🔧 **TypeScript**: Full type safety and IntelliSense support

## Updating the Package

1. Make your changes
2. Update version: `npm version patch`
3. Build: `npm run build`
4. Publish: `npm publish`

## Unpublishing (Emergency Only)

If you need to unpublish (within 72 hours):
```bash
npm unpublish @jackhua/mini-langchain@0.1.0
```

Note: Unpublishing is discouraged. Consider publishing a new patch version instead.