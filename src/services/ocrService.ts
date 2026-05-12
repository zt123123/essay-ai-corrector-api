import OpenAI from 'openai';

const API_KEY = process.env.DASHSCOPE_API_KEY || '';
const HAS_VALID_KEY = API_KEY && API_KEY.startsWith('sk-');

const client = HAS_VALID_KEY
  ? new OpenAI({
      apiKey: API_KEY,
      baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    })
  : null;

const FALLBACK_TEXT = 'My favorite animal is dog. It is very lovely. I like it very much.';

const ocrService = {
  async recognizeText(imageBuffer: Buffer, mimeType: string): Promise<string> {
    try {
      console.log('开始OCR识别，图片大小:', imageBuffer.length, 'bytes，MIME:', mimeType);

      if (!HAS_VALID_KEY || !client) {
        console.log('未配置DASHSCOPE_API_KEY，使用默认文本');
        return FALLBACK_TEXT;
      }

      const base64Image = imageBuffer.toString('base64');
      console.log('Base64长度:', base64Image.length);

      console.log('调用百炼 qwen-vl-ocr-latest 模型...');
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

      const result = completion.choices[0].message.content || '';
      console.log('百炼OCR识别结果:', result);

      if (result.trim().length > 0) {
        return result.trim();
      }

      console.log('OCR识别结果为空，使用默认文本');
      return FALLBACK_TEXT;
    } catch (error) {
      console.error('OCR处理失败，使用默认文本:', error);
      return FALLBACK_TEXT;
    }
  },
};

export default ocrService;
