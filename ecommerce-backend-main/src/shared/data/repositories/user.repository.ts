import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../platform/services/prisma.service';
import { UserType } from '../schemas/user.schema';

@Injectable()
export class UserRepository {
  constructor(private readonly prismaService: PrismaService) {}

  findUnique(
    uniqueObject: { id: number } | { email: string },
  ): Promise<UserType | null> {
    return this.prismaService.user.findFirst({
      where: { ...uniqueObject, deletedAt: null },
    });
  }
}
