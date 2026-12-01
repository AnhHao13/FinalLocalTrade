import { Module } from '@nestjs/common';

import { BrandController } from './brand.controller';
import { CatalogRepository } from './catalog.repo';
import { CatalogService } from './catalog.service';
import { CategoryController } from './category.controller';
import { ProductController } from './product.controller';

@Module({
  controllers: [BrandController, CategoryController, ProductController],
  providers: [CatalogRepository, CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
