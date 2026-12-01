import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const AddCartItemRequestSchema = z
  .object({
    skuId: z.coerce.number().int().positive(),
    quantity: z.coerce.number().int().positive(),
  })
  .strict();

export const UpdateCartItemRequestSchema = z
  .object({
    quantity: z.coerce.number().int().nonnegative(),
  })
  .strict();

export const CartItemParamsSchema = z
  .object({
    cartItemId: z.coerce.number().int().positive(),
  })
  .strict();

export class AddCartItemRequestDto extends createZodDto(
  AddCartItemRequestSchema,
) {}

export class UpdateCartItemRequestDto extends createZodDto(
  UpdateCartItemRequestSchema,
) {}

export class CartItemParamsDto extends createZodDto(CartItemParamsSchema) {}

export type AddCartItemRequestType = z.infer<typeof AddCartItemRequestSchema>;
export type UpdateCartItemRequestType = z.infer<
  typeof UpdateCartItemRequestSchema
>;
