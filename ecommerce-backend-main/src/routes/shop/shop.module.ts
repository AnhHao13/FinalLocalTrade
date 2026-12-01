import { Module } from '@nestjs/common';
import { ShopService } from './shop.service';
import { ShopController } from './shop.controller';
import { ShopRepository } from './shop.repo';

@Module({
  providers: [ShopService, ShopRepository],
  controllers: [ShopController],
})
export class ShopModule {}
