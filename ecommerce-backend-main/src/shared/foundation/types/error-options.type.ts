import { HttpStatus } from '@nestjs/common';

export interface ErrorOptions {
  field?: string | string[];
}

export interface ErrorMetadata {
  errorCode: string;
  messageKey: string;
  status: HttpStatus;
  description: string;
}

export type ErrorRegistry<T extends string> = Record<T, ErrorMetadata>;
