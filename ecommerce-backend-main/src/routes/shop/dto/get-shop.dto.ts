import { createZodDto } from 'nestjs-zod';
import { ShopSchema } from '../shop.model';

/** Shop detail response */
export class GetShopResponseDto extends createZodDto(ShopSchema) {}
