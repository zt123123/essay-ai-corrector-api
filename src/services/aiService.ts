import OpenAI from 'openai';

interface GrammarError {
  original: string;
  corrected: string;
  explanation: string;
}

const API_KEY = process.env.DASHSCOPE_API_KEY || '';
const HAS_VALID_KEY = API_KEY && API_KEY.startsWith('sk-');

const openai = HAS_VALID_KEY
  ? new OpenAI({
      apiKey: API_KEY,
      baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    })
  : null;

const MOCK_ERRORS: GrammarError[] = [
  {
    original: 'My favorite animal is dog.',
    corrected: 'My favorite animal is a dog.',
    explanation: '需要在dog前加不定冠词a，因为dog是可数名词单数',
  },
  {
    original: 'It is very lovely.',
    corrected: 'It is very cute.',
    explanation: 'lovely通常用于形容人或事物令人愉悦，cute更适合形容小动物',
  },
  {
    original: 'I like it very much.',
    corrected: 'I like it very much.',
    explanation: '这句话语法正确',
  },
];

const aiService = {
  async correctEssay(text: string): Promise<GrammarError[]> {
    if (!HAS_VALID_KEY || !openai) {
      console.log('未配置DASHSCOPE_API_KEY，使用模拟数据');
      return MOCK_ERRORS;
    }

    try {
      console.log('开始调用阿里云百炼API进行批改');
      const prompt = `请批改以下儿童英文作文，识别语法错误，并为每一处错误提供修正后的正确语句和简要解释。

作文内容：
${text}

请严格按照以下JSON格式返回结果，不要包含其他内容：
[
  {"original": "错误句子", "corrected": "修正后的句子", "explanation": "中文解释"},
  ...
]

重要：explanation字段必须使用中文进行解释说明。`;

      const response = await openai.chat.completions.create(
        {
          model: 'qwen-plus',
          messages: [
            {
              role: 'system',
              content:
                '你是一位专业的英语教师，擅长批改儿童英文作文，能够准确识别语法错误并提供清晰的修正建议。请严格按照要求的JSON格式返回结果。explanation字段必须使用中文回答。',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.3,
        },
        { timeout: 30000 },
      );

      const result = response.choices[0].message.content || '';
      console.log('百炼API返回结果:', result);
      const errors = this.parseCorrectionResult(result);
      return errors.length > 0 ? errors : MOCK_ERRORS;
    } catch (error) {
      console.error('AI批改失败，使用模拟数据:', error);
      return MOCK_ERRORS;
    }
  },

  parseCorrectionResult(result: string): GrammarError[] {
    try {
      const jsonMatch = result.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed)) {
          return parsed.map((item: any) => ({
            original: item.original || '',
            corrected: item.corrected || '',
            explanation: item.explanation || '',
          }));
        }
      }
    } catch (e) {
      console.error('解析AI返回结果失败:', e);
    }
    return [];
  },
};

export default aiService;
