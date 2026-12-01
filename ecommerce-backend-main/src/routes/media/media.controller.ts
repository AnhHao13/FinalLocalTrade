import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';

import { ActiveUser, CreatedMessage, OkMessage } from 'src/shared/http';
import { Filter, Filters, PaginationWithSortDto } from 'src/shared/http';

import { MEDIA_SUCCESS } from './media.constants';
import { MediaService } from './media.service';
import {
  BatchPresignUploadRequestDto,
  BatchPresignUploadResponseDto,
  ConfirmUploadRequestDto,
  GetMediaDetailResponseDto,
  GetMediaParamsDto,
  GetMediasResponseDto,
  PresignUploadRequestDto,
  PresignUploadResponseDto,
} from './dto';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  /**
   * Generate a presigned URL for a single file upload.
   * Client uses the returned URL to PUT the file directly to S3.
   */
  @Post('presign')
  @ZodSerializerDto(PresignUploadResponseDto)
  @CreatedMessage(MEDIA_SUCCESS.PRESIGN_SUCCESS)
  generatePresignedUrl(
    @Body() body: PresignUploadRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.mediaService.generatePresignedUrl({ data: body, userId });
  }

  /**
   * Generate presigned URLs for multiple files at once.
   */
  @Post('presign/batch')
  @ZodSerializerDto(BatchPresignUploadResponseDto)
  @CreatedMessage(MEDIA_SUCCESS.PRESIGN_SUCCESS)
  generateBatchPresignedUrls(
    @Body() body: BatchPresignUploadRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.mediaService.generateBatchPresignedUrls({ data: body, userId });
  }

  /**
   * Confirm that a file has been uploaded to S3 via presigned URL.
   * Must be called after the client successfully PUTs the file.
   */
  @Post('confirm')
  @ZodSerializerDto(GetMediaDetailResponseDto)
  @CreatedMessage(MEDIA_SUCCESS.CONFIRM_SUCCESS)
  confirmUpload(
    @Body() body: ConfirmUploadRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.mediaService.confirmUpload({ key: body.key, userId });
  }

  /**
   * List media with pagination, filtering, and sorting.
   */
  @Get()
  @ZodSerializerDto(GetMediasResponseDto)
  getMedias(
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.mediaService.getMedias({ query, filters });
  }

  /**
   * Get a single media by ID.
   */
  @Get(':mediaId')
  @ZodSerializerDto(GetMediaDetailResponseDto)
  getMediaById(@Param() params: GetMediaParamsDto) {
    return this.mediaService.getMediaById(params.mediaId);
  }

  /**
   * Delete a media (soft-delete + S3 object removal).
   */
  @Delete(':mediaId')
  @OkMessage(MEDIA_SUCCESS.DELETE_SUCCESS)
  deleteMedia(
    @Param() params: GetMediaParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.mediaService.deleteMedia({ id: params.mediaId, userId });
  }
}
