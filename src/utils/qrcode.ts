import QRCode from 'qrcode';

export interface BatchQRData {
  batchId: string;
  drugName: string;
  manufacturer: string;
  manufactureDate: string;
  expiryDate: string;
}

/**
 * Generate QR code as Data URL
 */
export const generateQRCode = async (data: BatchQRData): Promise<string> => {
  try {
    const jsonData = JSON.stringify(data);
    const qrDataURL = await QRCode.toDataURL(jsonData, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });
    return qrDataURL;
  } catch (error) {
    console.error('QR generation error:', error);
    throw new Error('Failed to generate QR code');
  }
};

/**
 * Parse QR code data
 */
export const parseQRData = (qrString: string): BatchQRData => {
  try {
    return JSON.parse(qrString);
  } catch (error) {
    throw new Error('Invalid QR code data');
  }
};

/**
 * Download QR code as image
 */
export const downloadQRCode = (dataURL: string, filename: string) => {
  const link = document.createElement('a');
  link.href = dataURL;
  link.download = `${filename}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
