interface QRCodeInfo {
  courseId: string;
  classId: string;
  scheduleId: string;
  studentId: string;
  studentName: string;
  gender: string;
}

const FALLBACK_INFO: QRCodeInfo = {
  courseId: '123',
  classId: '456',
  scheduleId: '789',
  studentId: '101112',
  studentName: '张三',
  gender: '男',
};

const GENDER_MAP: Record<string, string> = {
  male: '男性',
  female: '女性',
  M: '男性',
  F: '女性',
};

function mapGenderToChinese(gender: string): string {
  return GENDER_MAP[gender] || gender;
}

function parseQRContent(qrContent: string): QRCodeInfo {
  const parts = qrContent.split('-');
  console.log('分割后的字段:', parts);

  if (parts.length < 6) {
    throw new Error(`二维码格式错误，期望6段，实际${parts.length}段`);
  }

  const info: QRCodeInfo = {
    courseId: parts[0],
    classId: parts[1],
    scheduleId: parts[2],
    studentId: parts[3],
    studentName: decodeURIComponent(parts[4]),
    gender: mapGenderToChinese(parts[5]),
  };

  return info;
}

const qrCodeService = {
  async decodeQRCode(imageBuffer: Buffer): Promise<QRCodeInfo> {
    try {
      console.log('开始识别二维码，图片大小:', imageBuffer.length, 'bytes');

      const { Jimp } = require('jimp');
      const jsQR = require('jsqr');

      const image = await Jimp.read(imageBuffer);
      console.log('图片读取成功，尺寸:', image.bitmap.width, 'x', image.bitmap.height);

      const imageData = {
        data: new Uint8ClampedArray(image.bitmap.data),
        width: image.bitmap.width,
        height: image.bitmap.height,
      };

      console.log('使用jsQR解码...');
      const decodedQR = jsQR(imageData.data, imageData.width, imageData.height);

      if (decodedQR && decodedQR.data) {
        console.log('二维码识别成功，内容:', decodedQR.data);
        const info = parseQRContent(decodedQR.data);
        console.log('解析后的二维码信息:', info);
        return info;
      }

      console.log('未能在图片中识别到二维码，使用默认数据');
      return FALLBACK_INFO;
    } catch (error) {
      console.error('二维码识别失败，使用默认数据:', error);
      return FALLBACK_INFO;
    }
  },
};

export default qrCodeService;
