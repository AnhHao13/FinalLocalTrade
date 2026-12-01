import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const HR_ERROR_REGISTRY = {
  ALREADY_CLOCKED_IN: {
    errorCode: 'HR_ALREADY_CLOCKED_IN',
    messageKey: 'HR.AlreadyClockedIn',
    status: HttpStatus.BAD_REQUEST,
    description: 'User has already clocked in for this shop today',
  },
  NOT_CLOCKED_IN: {
    errorCode: 'HR_NOT_CLOCKED_IN',
    messageKey: 'HR.NotClockedIn',
    status: HttpStatus.NOT_FOUND,
    description: 'No pending clock-in found for the user',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type HRErrorKey = keyof typeof HR_ERROR_REGISTRY;
