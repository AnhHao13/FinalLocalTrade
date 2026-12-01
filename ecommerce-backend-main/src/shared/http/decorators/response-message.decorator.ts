import {
  applyDecorators,
  HttpCode,
  HttpStatus,
  SetMetadata,
} from '@nestjs/common';

export const RESPONSE_MESSAGE_KEY = 'response_message';

export const ResponseMessage = (message: string) =>
  SetMetadata(RESPONSE_MESSAGE_KEY, message);

const ResponseStatusMessage = (statusCode: number, message: string) =>
  applyDecorators(HttpCode(statusCode), ResponseMessage(message));

export const OkMessage = (message: string) =>
  ResponseStatusMessage(HttpStatus.OK, message);

export const CreatedMessage = (message: string) =>
  ResponseStatusMessage(HttpStatus.CREATED, message);

export const NoContentMessage = (message: string) =>
  ResponseStatusMessage(HttpStatus.NO_CONTENT, message);
