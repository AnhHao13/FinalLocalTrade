import {
  Body,
  Controller,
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

import { REVIEW_SUCCESS } from './review.constants';
import {
  CreateReviewRequestDto,
  ProductReviewParamsDto,
  ReviewParamsDto,
  UpdateReviewRequestDto,
} from './dto';
import { ReviewService } from './review.service';

@Controller('reviews')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Get('products/:productId')
  @IsPublic()
  getProductReviews(
    @Param() params: ProductReviewParamsDto,
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.reviewService.getProductReviews({
      productId: params.productId,
      query,
      filters,
    });
  }

  @Post()
  @CreatedMessage(REVIEW_SUCCESS.CREATED)
  createReview(
    @ActiveUser('userId') userId: number,
    @Body() body: CreateReviewRequestDto,
  ) {
    return this.reviewService.createReview(userId, body);
  }

  @Patch(':reviewId')
  @OkMessage(REVIEW_SUCCESS.UPDATED)
  updateReview(
    @ActiveUser('userId') userId: number,
    @Param() params: ReviewParamsDto,
    @Body() body: UpdateReviewRequestDto,
  ) {
    return this.reviewService.updateReview(userId, params.reviewId, body);
  }
}
