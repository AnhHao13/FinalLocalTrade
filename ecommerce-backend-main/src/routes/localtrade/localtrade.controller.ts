import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Header,
  StreamableFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';

import { ActiveUser, IsPublic, SkipResponseTransform } from 'src/shared/http';

import {
  DeliveryStatusDto,
  OcopProductDto,
  OcopReviewDto,
  OcopSearchDto,
  OcopStockDto,
  SettingsUpdateDto,
  TestEmailDto,
} from './ocop.dto';
import { MAX_EVIDENCE_BYTES, type OcopEvidenceFile } from './ocop-evidence';

const submissionFiles = FileFieldsInterceptor(
  [
    { name: 'evidence', maxCount: 1 },
    { name: 'photo', maxCount: 1 },
  ],
  { limits: { fileSize: MAX_EVIDENCE_BYTES, files: 2 } },
);
type SubmissionFiles = {
  evidence?: OcopEvidenceFile[];
  photo?: OcopEvidenceFile[];
};
import { OcopService } from './ocop.service';
import { LocalTradeOrders } from './localtrade-orders.service';
import { AdminSettings } from './admin-settings.service';

@Controller('localtrade')
export class LocalTradeController {
  constructor(
    private readonly ocop: OcopService,
    private readonly orders: LocalTradeOrders,
    private readonly settings: AdminSettings,
  ) {}

  @IsPublic()
  @Get('catalog')
  catalog(@Query() query: OcopSearchDto) {
    return this.ocop.list(query);
  }

  @IsPublic()
  @Get('facets')
  facets() {
    return this.ocop.facets();
  }

  @IsPublic()
  @Get('catalog/:productId')
  detail(@Param('productId', ParseIntPipe) productId: number) {
    return this.ocop.detail(productId);
  }

  @IsPublic()
  @Get('photos/:id')
  @SkipResponseTransform()
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async photo(@Param('id', ParseIntPipe) id: number) {
    const file = await this.ocop.photo(id);
    return new StreamableFile(file.data, { type: file.type });
  }

  @IsPublic()
  @Get('verify/:code')
  verify(@Param('code') code: string) {
    return this.ocop.lookup(code);
  }

  @Get('session')
  session(@ActiveUser('userId') userId: number) {
    return this.ocop.actor(userId);
  }

  @Get('seller/products')
  sellerProducts(@ActiveUser('userId') userId: number) {
    return this.ocop.staffList(userId, false);
  }

  @Post('seller/products')
  @UseInterceptors(submissionFiles)
  submit(
    @ActiveUser('userId') userId: number,
    @Body() body: OcopProductDto,
    @UploadedFiles() files: SubmissionFiles = {},
  ) {
    return this.ocop.submit(
      userId,
      body,
      files.evidence?.[0],
      undefined,
      files.photo?.[0],
    );
  }

  @Patch('seller/products/:productId')
  @UseInterceptors(submissionFiles)
  edit(
    @ActiveUser('userId') userId: number,
    @Param('productId', ParseIntPipe) productId: number,
    @Body() body: OcopProductDto,
    @UploadedFiles() files: SubmissionFiles = {},
  ) {
    return this.ocop.submit(
      userId,
      body,
      files.evidence?.[0],
      productId,
      files.photo?.[0],
    );
  }

  @Delete('seller/products/:productId')
  archive(
    @ActiveUser('userId') userId: number,
    @Param('productId', ParseIntPipe) productId: number,
  ) {
    return this.ocop.archive(userId, productId);
  }

  @Patch('seller/products/:productId/stock')
  stock(
    @ActiveUser('userId') userId: number,
    @Param('productId', ParseIntPipe) productId: number,
    @Body() body: OcopStockDto,
  ) {
    return this.ocop.adjustStock(userId, productId, body.delta);
  }

  @Get('admin/reviews')
  queue(@ActiveUser('userId') userId: number) {
    return this.ocop.staffList(userId, true);
  }

  @Patch('admin/reviews/:productId')
  review(
    @ActiveUser('userId') userId: number,
    @Param('productId', ParseIntPipe) productId: number,
    @Body() body: OcopReviewDto,
  ) {
    return this.ocop.review(userId, productId, body);
  }

  @Get('admin/settings')
  listSettings(@ActiveUser('userId') userId: number) {
    return this.settings.list(userId);
  }

  @Patch('admin/settings')
  updateSettings(
    @ActiveUser('userId') userId: number,
    @Body() body: SettingsUpdateDto,
  ) {
    return this.settings.update(userId, body.values);
  }

  @Post('admin/settings/test-email')
  testEmail(@ActiveUser('userId') userId: number, @Body() body: TestEmailDto) {
    return this.settings.testEmail(userId, body.to);
  }

  @Get('evidence/:productId')
  @SkipResponseTransform()
  async evidence(
    @ActiveUser('userId') userId: number,
    @Param('productId', ParseIntPipe) productId: number,
  ) {
    const file = await this.ocop.evidence(userId, productId);
    const ext =
      file.evidenceType === 'application/pdf'
        ? 'pdf'
        : file.evidenceType.split('/')[1];
    return new StreamableFile(file.evidence, {
      type: file.evidenceType,
      disposition: `attachment; filename="ocop-${productId}.${ext}"`,
    });
  }

  @Get('seller/orders')
  sellerOrders(@ActiveUser('userId') userId: number) {
    return this.orders.sellerOrders(userId);
  }

  @Patch('seller/orders/:orderId')
  delivery(
    @ActiveUser('userId') userId: number,
    @Param('orderId', ParseIntPipe) orderId: number,
    @Body() body: DeliveryStatusDto,
  ) {
    return this.orders.updateDelivery(userId, orderId, body.action);
  }

  @Get('statistics')
  statistics(@ActiveUser('userId') userId: number) {
    return this.orders.statistics(userId);
  }

  @Post('orders/:orderId/reorder')
  reorder(
    @ActiveUser('userId') userId: number,
    @Param('orderId', ParseIntPipe) orderId: number,
  ) {
    return this.orders.reorder(userId, orderId);
  }

  @Get('orders/:orderId/payment')
  payment(
    @ActiveUser('userId') userId: number,
    @Param('orderId', ParseIntPipe) orderId: number,
  ) {
    return this.orders.checkoutDetails(userId, orderId);
  }
}
