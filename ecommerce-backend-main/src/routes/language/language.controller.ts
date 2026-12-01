import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';

import {
  ActiveUser,
  CreatedMessage,
  IsPublic,
  OkMessage,
} from 'src/shared/http';
import { MessageResponseDto } from 'src/shared/http';

import { LANGUAGE_SUCCESS } from './language.constants';
import { LanguageService } from './language.service';
import {
  CreateLanguageRequestDto,
  GetLanguageDetailRequestDto,
  GetLanguagesResponseDto,
  LanguageDetailResponseDto,
  LanguageResponseDto,
} from './dto';

@Controller('languages')
export class LanguageController {
  constructor(private readonly languageService: LanguageService) {}

  @Post('')
  @ZodSerializerDto(LanguageResponseDto)
  @CreatedMessage(LANGUAGE_SUCCESS.CREATE_SUCCESS)
  createLanguage(
    @Body() body: CreateLanguageRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.languageService.createLanguage({ body, createdById: userId });
  }

  @Get('')
  @IsPublic()
  @ZodSerializerDto(GetLanguagesResponseDto)
  findAllLanguages() {
    return this.languageService.findAllLanguages();
  }

  @Get(':languageId')
  @IsPublic()
  @ZodSerializerDto(LanguageDetailResponseDto)
  findLanguageById(@Param() params: GetLanguageDetailRequestDto) {
    return this.languageService.findLanguageById(params.languageId);
  }

  @Put(':languageId')
  @ZodSerializerDto(LanguageResponseDto)
  @OkMessage(LANGUAGE_SUCCESS.UPDATE_SUCCESS)
  updateLanguage(
    @Param() params: GetLanguageDetailRequestDto,
    @Body() body: CreateLanguageRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.languageService.updateLanguage({
      id: params.languageId,
      body,
      updatedById: userId,
    });
  }

  @Delete(':languageId')
  @ZodSerializerDto(MessageResponseDto)
  @OkMessage(LANGUAGE_SUCCESS.DELETE_SUCCESS)
  async deleteLanguage(@Param() params: GetLanguageDetailRequestDto) {
    await this.languageService.deleteLanguage(params.languageId);
  }
}
