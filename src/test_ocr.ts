import OpenAI from 'openai';
import { readFileSync } from 'fs';
import path from 'path';

const API_KEY = process.env.DASHSCOPE_API_KEY || '';
const HAS_VALID_KEY = API_KEY && API_KEY.startsWith('sk-');

const client = HAS_VALID_KEY
  ? new OpenAI({
      apiKey: API_KEY,
      baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    })
  : null;

const encodeImage = (imagePath: string): string => {
  const imageFile = readFileSync(imagePath);
  return imageFile.toString('base64');
};

const getImageMimeType = (imagePath: string): string => {
  const ext = path.extname(imagePath).toLowerCase();
  const mimeMap: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  };
  return mimeMap[ext] || 'image/jpeg';
};

async function testOCR() {
  const imagePath = process.argv[2] || path.join(__dirname, '../../homework.jpg');
  console.log('测试图片路径:', imagePath);
  console.log('API Key状态:', HAS_VALID_KEY ? '已配置' : '未配置');

  if (!HAS_VALID_KEY || !client) {
    console.log('未配置DASHSCOPE_API_KEY，跳过测试');
    return;
  }

  const base64Image = encodeImage(imagePath);
  const mimeType = getImageMimeType(imagePath);
  console.log('图片MIME类型:', mimeType);
  console.log('Base64长度:', base64Image.length);

  console.log('\n开始调用百炼 qwen-vl-ocr-latest 模型...');
  const completion = await client.chat.completions.create({
    model: 'qwen-vl-ocr-latest',
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: {
              url: `data:${mimeType};base64,${base64Image}`,
            },
            min_pixels: 32 * 32 * 3,
            max_pixels: 32 * 32 * 8192,
          } as any,
          {
            type: 'text',
            text: '请提取图片中所有手写的英文作文内容，只输出手写的英文文字，不要包含预印的模板文字和说明。保持原文的拼写和语法，即使有错误也不要修正。',
          },
        ],
      },
    ],
  });

  console.log('\n=== OCR识别结果 ===');
  console.log(completion.choices[0].message.content);
}

testOCR().catch(console.error);
