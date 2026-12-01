import { Injectable } from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';
import { PrismaService } from 'src/shared/platform';
import { ConversationType, RoleName } from 'src/shared/foundation';

@Injectable()
export class ConversationRepository {
  constructor(private readonly prisma: PrismaService) {}

  findUserConversations(userId: number) {
    return this.prisma.conversation.findMany({
      where: {
        participants: { some: { userId } },
      },
      include: {
        participants: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  createConversation(
    type: ConversationType,
    title: string | null,
    uniqueParticipantIds: number[],
  ) {
    return this.prisma.conversation.create({
      data: {
        type,
        title,
        participants: {
          createMany: {
            data: uniqueParticipantIds.map((userId, i) => ({
              userId,
              role: i === 0 ? 'OWNER' : 'MEMBER',
            })),
          },
        },
      },
      include: {
        participants: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
        },
      },
    });
  }

  findMessages(conversationId: number, skip: number, take: number) {
    return this.prisma.conversationMessage.findMany({
      where: { conversationId },
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
      },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    });
  }

  createMessage(
    conversationId: number,
    senderId: number,
    content: string,
    isAiGenerated: boolean = false,
    attachments?: Prisma.InputJsonValue,
  ) {
    return this.prisma.conversationMessage.create({
      data: {
        conversationId,
        senderId,
        content,
        isAiGenerated,
        attachments,
      },
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
      },
    });
  }

  updateLastMessageAt(conversationId: number, date: Date) {
    return this.prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: date },
    });
  }

  findConversationType(conversationId: number) {
    return this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { type: true },
    });
  }

  markAsRead(conversationId: number, userId: number, date: Date) {
    return this.prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: date },
    });
  }

  findHistoryForAI(conversationId: number, take: number) {
    return this.prisma.conversationMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  findAdminUser() {
    return this.prisma.user.findFirst({
      where: {
        deletedAt: null,
        role: {
          name: RoleName.Admin,
          deletedAt: null,
        },
      },
      orderBy: { id: 'asc' },
      select: { id: true },
    });
  }

  findParticipant(conversationId: number, userId: number) {
    return this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
  }
}
