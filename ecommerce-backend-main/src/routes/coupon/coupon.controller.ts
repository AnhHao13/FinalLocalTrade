import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import {
  ActiveUser,
  Auth,
  CreatedMessage,
  OkMessage,
} from 'src/shared/http';
import { AuthMethod } from 'src/shared/foundation';
import type { AccessTokenPayload } from 'src/shared/foundation';

import { COUPON_SUCCESS } from './coupon.constants';
import { CouponService } from './coupon.service';
import {
  CreateCouponDto,
  UpdateCouponDto,
  ValidateCouponDto,
  CouponIdParamDto,
} from './dto/coupon.dto';

@Controller()
export class CouponController {
  constructor(private readonly couponService: CouponService) {}

  // ─── Public ─────────────────────────────────────────────────────────────

  @Post('coupons/validate')
  @Auth(AuthMethod.BEARER)
  validateCoupon(
    @Body() body: ValidateCouponDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.couponService.validate(
      body.code,
      body.orderAmount,
      user.userId,
    );
  }

  // ─── Admin CRUD ──────────────────────────────────────────────────────────

  @Get('admin/coupons')
  getAllCoupons() {
    return this.couponService.findAll();
  }

  @Post('admin/coupons')
  @CreatedMessage(COUPON_SUCCESS.CREATED)
  createCoupon(
    @Body() body: CreateCouponDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.couponService.create(body, user.userId);
  }

  @Patch('admin/coupons/:couponId')
  @OkMessage(COUPON_SUCCESS.UPDATED)
  updateCoupon(
    @Param() params: CouponIdParamDto,
    @Body() body: UpdateCouponDto,
  ) {
    return this.couponService.update(params.couponId, body);
  }

  @Delete('admin/coupons/:couponId')
  @OkMessage(COUPON_SUCCESS.DELETED)
  deleteCoupon(@Param() params: CouponIdParamDto) {
    return this.couponService.delete(params.couponId);
  }
}
