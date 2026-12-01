import { Injectable } from '@nestjs/common';

import { PrismaService } from 'src/shared/platform';

import { LanguageType, LanguageWithRelationsType } from './language.model';
import { CreateLanguageRequestType } from './dto/create-language.dto';
import { UpdateLanguageRequestType } from './dto/update-language.dto';

@Injectable()
export class LanguageRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async createLanguage({
    createdById,
    data,
  }: {
    createdById: number;
    data: CreateLanguageRequestType;
  }): Promise<LanguageType> {
    return await this.prismaService.language.create({
      data: {
        ...data,
        createdById,
      },
    });
  }

  async findById(id: string): Promise<LanguageWithRelationsType | null> {
    return await this.prismaService.language.findUnique({
      where: { id, deletedAt: null },
      include: {
        createdBy: true,
        updatedBy: true,
        deletedBy: true,
      },
    });
  }

  async findAll(): Promise<LanguageType[]> {
    return await this.prismaService.language.findMany({
      where: { deletedAt: null },
    });
  }

  async update({
    id,
    updatedById,
    data,
  }: {
    id: string;
    updatedById: number;
    data: UpdateLanguageRequestType;
  }): Promise<LanguageType> {
    return await this.prismaService.language.update({
      where: { id, deletedAt: null },
      data: {
        ...data,
        updatedById,
      },
    });
  }

  async delete(
    id: string,
    deletedById?: number,
    isHardDelete: boolean = true,
  ): Promise<LanguageType> {
    if (isHardDelete) {
      return await this.prismaService.language.delete({
        where: { id },
      });
    } else {
      return await this.prismaService.language.update({
        where: { id, deletedAt: null },
        data: {
          deletedById,
          deletedAt: new Date(),
        },
      });
    }
  }
}
