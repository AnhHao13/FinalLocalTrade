import { createErrorFactory } from 'src/shared/foundation';

import { CONVERSATION_ERROR_REGISTRY } from './conversation.constants';

const create = createErrorFactory(CONVERSATION_ERROR_REGISTRY);

export const ConversationErrors = {
  NotParticipant: () => create('NOT_PARTICIPANT'),
} as const;
