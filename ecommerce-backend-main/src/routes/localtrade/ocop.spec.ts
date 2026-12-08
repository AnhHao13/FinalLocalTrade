import { OcopProductSchema, OcopReviewSchema } from './ocop.dto';
import { MAX_EVIDENCE_BYTES, parseEvidence } from './ocop-evidence';

const listing = {
  name: 'Trà sen',
  description: 'Mô tả sản phẩm',
  producer: 'Chủ thể demo',
  province: 'Đồng Tháp',
  certificate: 'DEMO-OCOP',
  stars: '4',
  categoryId: '1',
  price: '88000',
  stock: '15',
  image: 'https://example.com/tra.jpg',
};

describe('LocalTrade OCOP input', () => {
  it('parses valid multipart values', () => {
    expect(OcopProductSchema.parse(listing)).toMatchObject({
      stars: 4,
      stock: 15,
      price: 88000,
    });
  });

  it.each([
    { stars: '6' },
    { stock: '-1' },
    { image: 'file:///tmp/file' },
    { certificate: '' },
  ])('rejects invalid listing values %o', (change) => {
    expect(OcopProductSchema.safeParse({ ...listing, ...change }).success).toBe(
      false,
    );
  });

  it('requires a reason for a rejection', () => {
    expect(OcopReviewSchema.safeParse({ decision: 'REJECTED' }).success).toBe(
      false,
    );
    expect(
      OcopReviewSchema.safeParse({
        decision: 'REJECTED',
        reason: 'Sai chứng nhận',
      }).success,
    ).toBe(true);
    expect(OcopReviewSchema.safeParse({ decision: 'VERIFIED' }).success).toBe(
      true,
    );
  });

  it('recognizes PDF from its bytes and rejects unsupported or oversized uploads', () => {
    expect(
      parseEvidence({ buffer: Buffer.from('%PDF-1.4\n') }).evidenceType,
    ).toBe('application/pdf');
    expect(() =>
      parseEvidence({ buffer: Buffer.from('unrecognized file') }),
    ).toThrow();
    expect(() =>
      parseEvidence({ buffer: Buffer.alloc(MAX_EVIDENCE_BYTES + 1) }),
    ).toThrow();
  });
});
