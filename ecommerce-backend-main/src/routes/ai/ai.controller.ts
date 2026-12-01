import { Body, Controller, Post } from '@nestjs/common';

import { ActiveUser, CreatedMessage } from 'src/shared/http';

import {
  ExtractVariantsFromImagesRequestDto,
  GenerateContentRequestDto,
  RecommendProductsRequestDto,
  TranslateContentRequestDto,
} from './dto';
import { AI_SUCCESS } from './ai.constant';
import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('recommendations')
  @CreatedMessage(AI_SUCCESS.RECOMMENDATIONS_READY)
  recommendProducts(
    @ActiveUser('userId') userId: number | undefined,
    @Body() body: RecommendProductsRequestDto,
  ) {
    return this.aiService.recommendProducts(userId, body);
  }

  @Post('content/generate')
  @CreatedMessage(AI_SUCCESS.CONTENT_GENERATED)
  generateContent(@Body() body: GenerateContentRequestDto) {
    return this.aiService.generateContent(body);
  }

  @Post('content/translate')
  @CreatedMessage(AI_SUCCESS.CONTENT_TRANSLATED)
  translateContent(@Body() body: TranslateContentRequestDto) {
    return this.aiService.translateContent(body);
  }

  @Post('products/variants-from-images')
  @CreatedMessage(AI_SUCCESS.VARIANTS_EXTRACTED)
  extractVariants(@Body() body: ExtractVariantsFromImagesRequestDto) {
    return this.aiService.extractVariantsFromImages(body);
  }
}
