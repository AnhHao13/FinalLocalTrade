import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const CONVERSATION_ERROR_REGISTRY = {
  NOT_PARTICIPANT: {
    errorCode: 'CONVERSATION_NOT_PARTICIPANT',
    messageKey: 'Conversation.NotParticipant',
    status: HttpStatus.FORBIDDEN,
    description: 'User is not a participant in this conversation',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type ConversationErrorKey = keyof typeof CONVERSATION_ERROR_REGISTRY;
