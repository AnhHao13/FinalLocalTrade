/**
 * Order domain types.
 *
 * Extracted from OrderService to follow the auth module pattern:
 * domain-level types live in `*.model.ts`, keeping services focused on logic.
 */
import { z } from 'zod';

/** A single line item prepared for order creation */
export const PreparedOrderLineSchema = z.object({
  skuId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  skuValue: z.string(),
  skuPrice: z.number().nonnegative(),
  image: z.string(),
  productId: z.number().int().positive(),
  productName: z.string(),
  translations: z.unknown(),
  sellerId: z.number().int().positive(),
});
export type PreparedOrderLine = z.infer<typeof PreparedOrderLineSchema>;

/** Lines grouped by seller — each group becomes one order */
export const SellerOrderGroupSchema = z.object({
  sellerId: z.number().int().positive(),
  lines: z.array(PreparedOrderLineSchema).min(1),
});
export type SellerOrderGroup = z.infer<typeof SellerOrderGroupSchema>;
