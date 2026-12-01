import { Module } from '@nestjs/common';
import { UserAddressService } from './user-address.service';
import { UserAddressController } from './user-address.controller';
import { UserAddressRepository } from './user-address.repo';

@Module({
  providers: [UserAddressService, UserAddressRepository],
  controllers: [UserAddressController],
})
export class UserAddressModule {}
