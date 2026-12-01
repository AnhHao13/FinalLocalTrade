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

import { ActiveUser, CreatedMessage, OkMessage } from 'src/shared/http';
import { Filter, Filters, PaginationWithSortDto } from 'src/shared/http';

import { CATALOG_SUCCESS } from './catalog.constants';
import { CatalogService } from './catalog.service';
import {
  BrandParamsDto,
  CreateBrandRequestDto,
  UpdateBrandRequestDto,
} from './dto';

@Controller('brands')
export class BrandController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  getBrands(
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.catalogService.getBrands({ query, filters });
  }

  @Get(':brandId')
  getBrandById(@Param() params: BrandParamsDto) {
    return this.catalogService.getBrandById(params.brandId);
  }

  @Post()
  @CreatedMessage(CATALOG_SUCCESS.BRAND_CREATED)
  createBrand(
    @Body() body: CreateBrandRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.catalogService.createBrand(body, userId);
  }

  @Patch(':brandId')
  @OkMessage(CATALOG_SUCCESS.BRAND_UPDATED)
  updateBrand(
    @Param() params: BrandParamsDto,
    @Body() body: UpdateBrandRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.catalogService.updateBrand(params.brandId, body, userId);
  }

  @Delete(':brandId')
  @OkMessage(CATALOG_SUCCESS.BRAND_DELETED)
  async deleteBrand(
    @Param() params: BrandParamsDto,
    @ActiveUser('userId') userId: number,
  ): Promise<void> {
    await this.catalogService.deleteBrand(params.brandId, userId);
  }
}
