export const receiptBucket = 'mpam-receipts';
export const receiptLimit = 4_000_000;
export const receiptAccept = 'image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf,.heic,.heif';
export const receiptExtensions: Record<string,string> = {
  'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp',
  'image/heic':'heic', 'image/heif':'heif', 'application/pdf':'pdf',
};

export function receiptType(data: Buffer) {
  if (data.length < 16) return '';
  if (data[0]===255 && data[1]===216 && data[2]===255) return 'image/jpeg';
  if (data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'image/png';
  if (data.toString('ascii',0,4)==='RIFF' && data.toString('ascii',8,12)==='WEBP') return 'image/webp';
  if (data.toString('ascii',0,5)==='%PDF-') return 'application/pdf';
  if (data.toString('ascii',4,8)==='ftyp') {
    const brand = data.toString('ascii',8,12);
    if (['heic','heix','hevc','hevx'].includes(brand)) return 'image/heic';
    if (['mif1','msf1'].includes(brand)) return 'image/heif';
  }
  return '';
}
