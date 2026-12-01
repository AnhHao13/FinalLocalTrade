import { Module } from '@nestjs/common';

import { OrderModule } from '../order/order.module';
import { PosController } from './pos.controller';
import { PosRepository } from './pos.repo';
import { PosService } from './pos.service';

@Module({
  imports: [OrderModule],
  controllers: [PosController],
  providers: [PosRepository, PosService],
})
export class PosModule {}
