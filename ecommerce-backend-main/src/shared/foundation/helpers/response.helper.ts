import { HttpStatus } from '@nestjs/common';
import { SuccessResponse } from '../types/api-response.type';
import { GENERAL_SUCCESS } from '../constants/success';

const createSuccess = <T>(
  data: T,
  message?: string,
  statusCode: HttpStatus = HttpStatus.OK,
): SuccessResponse<T> => ({
  success: true,
  statusCode,
  ...(message && { message }),
  data,
});

export const ApiResult = {
  ok: <T>(data: T, message?: string) => createSuccess(data, message),

  created: <T>(data: T, message: string = GENERAL_SUCCESS.CREATED) =>
    createSuccess(data, message, HttpStatus.CREATED),

  noContent: (
    message: string = GENERAL_SUCCESS.NO_CONTENT,
  ): SuccessResponse<never> => ({
    success: true,
    statusCode: HttpStatus.NO_CONTENT,
    ...(message && { message }),
  }),
};
