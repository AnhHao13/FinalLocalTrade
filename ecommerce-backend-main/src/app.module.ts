import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ZodSerializerInterceptor } from 'nestjs-zod';

import { AllExceptionsFilter } from 'src/shared/http';
import {
  MetricsInterceptor,
  ResponseInterceptor,
} from 'src/shared/http';
import { CustomZodValidationPipe } from 'src/shared/http';
import { SharedModule } from 'src/shared/shared.module';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthController } from './health.controller';
import { MetricsController } from './metrics.controller';
import { AuthModule } from './routes/auth/auth.module';
import { LanguageModule } from './routes/language/language.module';
import { PermissionModule } from './routes/permission/permission.module';
import { RoleModule } from './routes/role/role.module';
import { ProfileModule } from './routes/profile/profile.module';
import { UserModule } from './routes/user/user.module';
import { UserAddressModule } from './routes/user-address/user-address.module';
import { MediaModule } from './routes/media/media.module';
import { ShopModule } from './routes/shop/shop.module';
import { AddressModule } from './routes/address/address.module';
import { CatalogModule } from './routes/catalog/catalog.module';
import { CartModule } from './routes/cart/cart.module';
import { OrderModule } from './routes/order/order.module';
import { PaymentModule } from './routes/payment/payment.module';
import { PosModule } from './routes/pos/pos.module';
import { NotificationModule } from './routes/notification/notification.module';
import { AiModule } from './routes/ai/ai.module';
import { ReviewModule } from './routes/review/review.module';
// ─── New Feature Modules ────────────────────────────────────────────────────
import { BannerModule } from './routes/banner/banner.module';
import { CouponModule } from './routes/coupon/coupon.module';
import { FeatureFlagModule } from './routes/feature-flag/feature-flag.module';
import { HRModule } from './routes/hr/hr.module';
import { QRModule } from './routes/qr/qr.module';
import { BlogModule } from './routes/blog/blog.module';
import { ConversationModule } from './routes/conversation/conversation.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    SharedModule,
    AuthModule,
    LanguageModule,
    PermissionModule,
    RoleModule,
    ProfileModule,
    UserModule,
    UserAddressModule,
    MediaModule,
    ShopModule,
    AddressModule,
    CatalogModule,
    CartModule,
    OrderModule,
    PaymentModule,
    PosModule,
    NotificationModule,
    AiModule,
    ReviewModule,
    // ─── New Feature Modules ─────────────────────────────────────────────────
    BannerModule,
    CouponModule,
    FeatureFlagModule,
    HRModule,
    QRModule,
    BlogModule,
    ConversationModule,
  ],
  controllers: [AppController, HealthController, MetricsController],
  providers: [
    AppService,
    {
      provide: APP_PIPE,
      useClass: CustomZodValidationPipe,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ZodSerializerInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
