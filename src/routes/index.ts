import express from 'express';
import uploadController from '../controllers/uploadController';

const router = express.Router();

// 上传接口
router.post('/upload', uploadController.uploadFile);

// 健康检查
router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

export default router;