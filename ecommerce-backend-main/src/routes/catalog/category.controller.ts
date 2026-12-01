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
  CategoryParamsDto,
  CreateCategoryRequestDto,
  UpdateCategoryRequestDto,
} from './dto';

@Controller('categories')
export class CategoryController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  @IsPublic()
  getCategories(
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.catalogService.getCategories({ query, filters });
  }

  @Get('tree')
  @IsPublic()
  getCategoryTree() {
    return this.catalogService.getCategoryTree();
  }

  @Get(':categoryId')
  @IsPublic()
  getCategoryById(@Param() params: CategoryParamsDto) {
    return this.catalogService.getCategoryById(params.categoryId);
  }

  @Post()
  @CreatedMessage(CATALOG_SUCCESS.CATEGORY_CREATED)
  createCategory(
    @Body() body: CreateCategoryRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.catalogService.createCategory(body, userId);
  }

  @Patch(':categoryId')
  @OkMessage(CATALOG_SUCCESS.CATEGORY_UPDATED)
  updateCategory(
    @Param() params: CategoryParamsDto,
    @Body() body: UpdateCategoryRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.catalogService.updateCategory(params.categoryId, body, userId);
  }

  @Delete(':categoryId')
  @OkMessage(CATALOG_SUCCESS.CATEGORY_DELETED)
  async deleteCategory(
    @Param() params: CategoryParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    await this.catalogService.deleteCategory(params.categoryId, userId);
  }
}
