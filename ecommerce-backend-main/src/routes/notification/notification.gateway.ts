import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { TokenService } from 'src/shared/platform';
import { envConfig } from 'src/shared/platform';

@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: envConfig.CORS_ALLOWED_ORIGINS ?? false,
    credentials: true,
  },
})
export class NotificationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  constructor(private readonly tokenService: TokenService) {}

  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(NotificationGateway.name);

  async handleConnection(client: Socket) {
    const userId = await this.resolveAuthenticatedUserId(client);
    if (!userId) {
      this.logger.warn(`Socket rejected (unauthorized): ${client.id}`);
      client.disconnect(true);
      return;
    }

    client.data.userId = userId;
    this.logger.debug(`Socket connected: ${client.id} (userId=${userId})`);
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('join-user-room')
  handleJoinUserRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { userId?: number },
  ) {
    void payload;
    const userId = this.getSocketUserId(client);
    if (!userId) {
      this.logger.warn(`Unauthorized room join attempt: ${client.id}`);
      return { error: 'General.Unauthorized' };
    }

    const room = this.userRoom(userId);
    void client.join(room);
    return { room };
  }

  emitToUser(userId: number, event: string, payload: unknown) {
    this.server.to(this.userRoom(userId)).emit(event, payload);
  }

  private userRoom(userId: number) {
    return `user:${userId}`;
  }

  private getSocketUserId(client: Socket): number | null {
    const userId = client.data.userId;
    return typeof userId === 'number' ? userId : null;
  }

  private async resolveAuthenticatedUserId(
    client: Socket,
  ): Promise<number | null> {
    const token = this.extractAccessToken(client);
    if (!token) {
      return null;
    }

    try {
      const payload = await this.tokenService.verifyAccessToken(token);
      return payload.userId;
    } catch {
      return null;
    }
  }

  private extractAccessToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken.startsWith('Bearer ')
        ? authToken.slice('Bearer '.length)
        : authToken;
    }

    const authorization = client.handshake.headers.authorization;
    if (
      typeof authorization === 'string' &&
      authorization.startsWith('Bearer ')
    ) {
      return authorization.slice('Bearer '.length);
    }

    return null;
  }
}
