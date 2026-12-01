import { Controller, Get, Param, Query } from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';

import { IsPublic } from 'src/shared/http';

import { AddressService } from './address.service';
import {
  AutocompleteQueryDto,
  AutocompleteResponseDto,
  GetDistrictsParamsDto,
  GetDistrictsResponseDto,
  GetProvincesResponseDto,
  GetWardsParamsDto,
  GetWardsResponseDto,
  PlaceDetailParamsDto,
  PlaceDetailResponseDto,
} from './dto';

@Controller('address')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  // ─── Goong Autocomplete ───────────────────────────────────────────

  /** Autocomplete address search (public, cached) */
  @Get('autocomplete')
  @IsPublic()
  @ZodSerializerDto(AutocompleteResponseDto)
  autocomplete(@Query() query: AutocompleteQueryDto) {
    return this.addressService.autocomplete(
      query.q,
      query.location,
      query.limit,
    );
  }

  /** Get place detail by placeId (public, cached) */
  @Get('places/:placeId')
  @IsPublic()
  @ZodSerializerDto(PlaceDetailResponseDto)
  getPlaceDetail(@Param() params: PlaceDetailParamsDto) {
    return this.addressService.getPlaceDetail(params.placeId);
  }

  // ─── GHN Master Data ─────────────────────────────────────────────

  /** Get all provinces (public, cached) */
  @Get('provinces')
  @IsPublic()
  @ZodSerializerDto(GetProvincesResponseDto)
  getProvinces() {
    return this.addressService.getProvinces();
  }

  /** Get districts by province ID (public, cached) */
  @Get('provinces/:provinceId/districts')
  @IsPublic()
  @ZodSerializerDto(GetDistrictsResponseDto)
  getDistricts(@Param() params: GetDistrictsParamsDto) {
    return this.addressService.getDistricts(params.provinceId);
  }

  /** Get wards by district ID (public, cached) */
  @Get('districts/:districtId/wards')
  @IsPublic()
  @ZodSerializerDto(GetWardsResponseDto)
  getWards(@Param() params: GetWardsParamsDto) {
    return this.addressService.getWards(params.districtId);
  }
}
