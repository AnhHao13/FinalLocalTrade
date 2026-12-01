import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';

import { ActiveUser } from 'src/shared/http';
import type { AccessTokenPayload } from 'src/shared/foundation';

import { ConversationService } from './conversation.service';
import {
  CreateConversationDto,
  SendMessageDto,
  ConversationIdParamDto,
  GetMessagesQueryDto,
} from './dto/conversation.dto';

@Controller('conversations')
export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

  @Get()
  getMyConversations(@ActiveUser() user: AccessTokenPayload) {
    return this.conversationService.findUserConversations(user.userId);
  }

  @Post()
  createConversation(
    @Body() body: CreateConversationDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.conversationService.createConversation(body, user.userId);
  }

  @Get(':conversationId/messages')
  getMessages(
    @Param() params: ConversationIdParamDto,
    @Query() query: GetMessagesQueryDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.conversationService.getMessages(params.conversationId, user.userId, query);
  }

  @Post(':conversationId/messages')
  sendMessage(
    @Param() params: ConversationIdParamDto,
    @Body() body: SendMessageDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.conversationService.sendMessage(params.conversationId, body, user.userId);
  }

  @Post(':conversationId/read')
  markRead(
    @Param() params: ConversationIdParamDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.conversationService.markAsRead(params.conversationId, user.userId);
  }
}
