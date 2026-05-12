declare module 'qrcode-reader' {
  class QrCode {
    callback: (err: any, value: { result: string }) => void;
    decode(image: any): void;
  }
  export default QrCode;
}