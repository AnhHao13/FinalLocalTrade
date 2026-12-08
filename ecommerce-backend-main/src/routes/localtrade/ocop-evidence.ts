import { BadRequestException } from '@nestjs/common';

export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;
export interface OcopEvidenceFile {
  buffer: Buffer;
}

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export function parsePhoto(file: OcopEvidenceFile) {
  if (!file.buffer.length || file.buffer.length > MAX_PHOTO_BYTES) {
    throw new BadRequestException('Ảnh sản phẩm tối đa 3 MB.');
  }
  const head = file.buffer.subarray(0, 12);
  const type = head
    .subarray(0, 8)
    .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ? 'image/png'
    : head.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
      ? 'image/jpeg'
      : head.subarray(0, 4).toString('latin1') === 'RIFF' &&
          head.subarray(8, 12).toString('latin1') === 'WEBP'
        ? 'image/webp'
        : null;
  if (!type)
    throw new BadRequestException('Ảnh sản phẩm phải là PNG, JPEG hoặc WEBP.');
  return { data: new Uint8Array(file.buffer), type };
}

export function parseEvidence(file?: OcopEvidenceFile) {
  if (!file?.buffer.length || file.buffer.length > MAX_EVIDENCE_BYTES) {
    throw new BadRequestException('Vui lòng tải minh chứng tối đa 5 MB.');
  }

  const signature = file.buffer.subarray(0, 8);
  const type = signature.subarray(0, 5).equals(Buffer.from('%PDF-'))
    ? 'application/pdf'
    : signature.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      ? 'image/png'
      : signature.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
        ? 'image/jpeg'
        : null;
  if (!type) {
    throw new BadRequestException('Minh chứng phải là ảnh PNG, JPEG hoặc PDF.');
  }
  return { evidence: new Uint8Array(file.buffer), evidenceType: type };
}
