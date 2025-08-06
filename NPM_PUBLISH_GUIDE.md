# Hướng dẫn Publish lên NPM

## Bước 1: Tạo tài khoản NPM (nếu chưa có)
1. Truy cập https://www.npmjs.com/signup
2. Tạo tài khoản với email của bạn

## Bước 2: Đăng nhập NPM trong terminal
```bash
npm login
# Hoặc
npm adduser
```

Nhập thông tin:
- Username: <username của bạn>
- Password: <password>
- Email: <email đã đăng ký>

## Bước 3: Kiểm tra đăng nhập
```bash
npm whoami
# Sẽ hiển thị username của bạn
```

## Bước 4: Publish package
```bash
# Publish lần đầu (cần --access public cho scoped package)
npm publish --access public

# Các lần publish sau
npm publish
```

## Bước 5: Kiểm tra package đã publish
Sau khi publish thành công, package sẽ có tại:
https://www.npmjs.com/package/@jackhua/mini-langchain

## Cài đặt và sử dụng

Người dùng có thể cài đặt:
```bash
npm install @jackhua/mini-langchain
```

Ví dụ sử dụng:
```typescript
import { 
  Gemini, 
  PromptTemplate, 
  LLMChain,
  createReActAgent,
  CalculatorTool 
} from '@jackhua/mini-langchain';

// Khởi tạo LLM
const llm = new Gemini({
  apiKey: process.env.GEMINI_API_KEY!
});

// Tạo chain đơn giản
const prompt = PromptTemplate.fromTemplate('Translate "{text}" to {language}');
const chain = new LLMChain({ llm, prompt });
const result = await chain.call({
  text: 'Hello world',
  language: 'Vietnamese'
});

// Hoặc tạo agent
const agent = createReActAgent({
  llm,
  tools: [new CalculatorTool()],
  verbose: true
});
```

## Lưu ý
- Package đã được build và test local thành công
- File .tgz đã được tạo: jackhua-mini-langchain-0.1.0.tgz
- Tất cả các file cần thiết đã có trong dist/

## Troubleshooting

Nếu gặp lỗi khi publish:
1. Kiểm tra tên package có bị trùng không
2. Đảm bảo đã đăng nhập npm
3. Với scoped package, cần `--access public` cho lần publish đầu tiên