import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import {
  ActiveUser,
  CreatedMessage,
  IsPublic,
  OkMessage,
} from 'src/shared/http';
import { Filter, Filters, PaginationWithSortDto } from 'src/shared/http';

import { CATALOG_SUCCESS } from './catalog.constants';
import { CatalogService } from './catalog.service';
import {
  CreateProductRequestDto,
  ProductParamsDto,
  UpdateProductRequestDto,
} from './dto';

@Controller('products')
export class ProductController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  getProducts(
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.catalogService.getProducts({ query, filters });
  }

  @Get('public')
  @IsPublic()
  getPublicProducts(
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.catalogService.getProducts({
      query,
      filters,
      publicOnly: true,
    });
  }

  @Get(':productId')
  getProductById(@Param() params: ProductParamsDto) {
    return this.catalogService.getProductById(params.productId);
  }

  @Get('public/:productId')
  @IsPublic()
  getPublicProductById(@Param() params: ProductParamsDto) {
    return this.catalogService.getProductById(params.productId, true);
  }

  @Post()
  @CreatedMessage(CATALOG_SUCCESS.PRODUCT_CREATED)
  createProduct(
    @Body() body: CreateProductRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.catalogService.createProduct(body, userId);
  }

  @Patch(':productId')
  @OkMessage(CATALOG_SUCCESS.PRODUCT_UPDATED)
  updateProduct(
    @Param() params: ProductParamsDto,
    @Body() body: UpdateProductRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.catalogService.updateProduct(params.productId, body, userId);
  }

  @Post(':productId/publish')
  @CreatedMessage(CATALOG_SUCCESS.PRODUCT_PUBLISHED)
  publishProduct(
    @Param() params: ProductParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.catalogService.publishProduct(params.productId, userId);
  }

  @Post(':productId/unpublish')
  @CreatedMessage(CATALOG_SUCCESS.PRODUCT_UNPUBLISHED)
  unpublishProduct(
    @Param() params: ProductParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.catalogService.unpublishProduct(params.productId, userId);
  }

  @Delete(':productId')
  @OkMessage(CATALOG_SUCCESS.PRODUCT_DELETED)
  async deleteProduct(
    @Param() params: ProductParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    await this.catalogService.deleteProduct(params.productId, userId);
  }
}
