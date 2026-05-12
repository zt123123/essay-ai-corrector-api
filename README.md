# Essay AI Corrector API

英文作文 AI 批改后端服务，基于 Express.js + TypeScript。接收答题纸图片，自动识别二维码、提取手写文字、AI 批改语法错误。

## 功能特性

- **图片上传** — 接收 Multipart 图片，内存中转处理（无持久化依赖）
- **二维码识别** — 解析答题纸上的学生信息二维码（Jimp + jsQR）
- **OCR 文字提取** — 调用阿里云百炼 qwen-vl-ocr 模型提取手写英文
- **AI 语法批改** — 调用阿里云百炼 qwen-plus 模型批改语法错误
- **降级容错** — 二维码/OCR/AI 任一环节失败，自动降级返回默认数据
- **健康检查** — `GET /api/health` 端点

## 项目结构

```
src/
├── app.ts                          # Express 应用入口
├── controllers/
│   └── uploadController.ts         # 上传控制器（Multipart → 二维码 → OCR → AI）
├── routes/
│   └── index.ts                    # 路由定义
├── services/
│   ├── qrCodeService.ts            # 二维码识别服务（Jimp + jsQR）
│   ├── ocrService.ts               # OCR 服务（阿里云百炼 qwen-vl-ocr）
│   └── aiService.ts                # AI 批改服务（阿里云百炼 qwen-plus）
├── test_ocr.ts                     # OCR 测试脚本
└── types/
    └── qrcode-reader.d.ts          # 类型声明
```

## 处理流程

```
客户端上传图片
       │
       ▼
┌──────────────┐
│  Multer 内存存储  │  ← 不写磁盘，适配云部署
└──────┬───────┘
       │
       ▼
┌──────────────┐     失败 → 降级返回默认学生信息
│  二维码识别     │
│  Jimp + jsQR  │
└──────┬───────┘
       │
       ▼
┌──────────────┐     失败 → 降级返回默认文本
│  OCR 文字提取   │
│  qwen-vl-ocr  │
└──────┬───────┘
       │
       ▼
┌──────────────┐     失败 → 降级返回模拟错误
│  AI 语法批改    │
│  qwen-plus    │
└──────┬───────┘
       │
       ▼
   返回 JSON 结果
```

## 快速开始

### 环境要求

- Node.js >= 18
- 阿里云百炼 API Key

### 安装运行

```bash
# 安装依赖
npm install

# 构建
npm run build

# 设置 API Key
export DASHSCOPE_API_KEY=sk-xxxxx

# 启动
npm start
```

服务默认运行在 `http://localhost:3001`，可通过 `PORT` 环境变量修改。

### 开发模式

```bash
npm run dev
```

## API 接口

### 上传批改

```
POST /api/upload
Content-Type: multipart/form-data

file: <图片文件>
```

**响应**

```json
{
  "qrCodeInfo": {
    "courseId": "123",
    "classId": "456",
    "scheduleId": "789",
    "studentId": "101112",
    "studentName": "张三",
    "gender": "男"
  },
  "originalText": "My favorite animal is dog. It is very lovely. I like it very much.",
  "errors": [
    {
      "original": "My favorite animal is dog.",
      "corrected": "My favorite animal is a dog.",
      "explanation": "需要在dog前加不定冠词a，因为dog是可数名词单数"
    }
  ]
}
```

### 健康检查

```
GET /api/health
```

```json
{ "status": "ok" }
```

## 环境变量

| 变量 | 必需 | 默认值 | 说明 |
|------|------|--------|------|
| `DASHSCOPE_API_KEY` | 否 | — | 阿里云百炼 API Key，以 `sk-` 开头。未配置时使用模拟数据 |
| `PORT` | 否 | `3001` | 服务端口 |

## 二维码格式

答题纸二维码内容格式为 `-` 分隔的 6 段字符串：

```
课程ID-班级ID-排课ID-学号-姓名(URI编码)-性别
```

示例：`123-456-789-101112-%E5%BC%A0%E4%B8%89-male`

## 技术栈

| 组件 | 技术 | 说明 |
|------|------|------|
| Web 框架 | Express.js | HTTP 服务 |
| 语言 | TypeScript | 类型安全 |
| 文件上传 | Multer (memoryStorage) | 内存中转，无磁盘依赖 |
| 二维码 | Jimp + jsQR | 图片读取 + 解码 |
| OCR | 阿里云百炼 qwen-vl-ocr | 手写文字识别 |
| AI 批改 | 阿里云百炼 qwen-plus | 语法错误批改 |
| SDK | OpenAI Node.js SDK | 百炼兼容 OpenAI 接口 |

## 部署

支持 Render 免费版部署，详见根目录 `render.yaml` 配置。

关键点：
- 使用 `memoryStorage` 无需持久化磁盘
- `PORT` 环境变量由 Render 自动注入
- 需在 Render 控制台配置 `DASHSCOPE_API_KEY`

## License

ISC
