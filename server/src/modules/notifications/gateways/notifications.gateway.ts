import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import type { AccessPayload } from '../../../common/auth.types';
import { allowedOrigins } from '../../../config/environment';
import { PrismaService } from '../../../prisma/prisma.service';
@WebSocketGateway({
  cors: {
    origin: (origin, callback) => callback(null, !origin || allowedOrigins().includes(origin)),
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly userSockets = new Map<string, Set<string>>();
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}
  async handleConnection(client: Socket) {
    try {
      const token: unknown =
        client.handshake.auth?.token || client.handshake.headers.authorization?.split(' ')[1];
      if (typeof token !== 'string') throw new Error();
      const payload = this.jwt.verify<AccessPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
        algorithms: ['HS256'],
      });
      if (typeof payload.userId !== 'string' || payload.purpose !== 'access') throw new Error();
      const user = await this.prisma.user.findUnique({
        where: { id: payload.userId },
        select: { status: true },
      });
      if (user?.status !== 'Active') throw new Error();
      const sockets = this.userSockets.get(payload.userId) || new Set<string>();
      sockets.add(client.id);
      this.userSockets.set(payload.userId, sockets);
      client.data.userId = payload.userId;
      await client.join(`user:${payload.userId}`);
      client.emit('connected', { userId: payload.userId, message: 'Connected to notifications' });
    } catch {
      client.disconnect(true);
    }
  }
  handleDisconnect(client: Socket) {
    const userId: unknown = client.data.userId;
    if (typeof userId !== 'string') return;
    const sockets = this.userSockets.get(userId);
    sockets?.delete(client.id);
    if (!sockets?.size) this.userSockets.delete(userId);
  }
  @SubscribeMessage('subscribe') handleSubscribe(@ConnectedSocket() client: Socket) {
    if (!client.data.userId) {
      client.disconnect(true);
      return;
    }
    return { event: 'subscribed', data: { message: 'Successfully subscribed to notifications' } };
  }
  @SubscribeMessage('ping') handlePing() {
    return { event: 'pong', data: { timestamp: new Date().toISOString() } };
  }
  sendNotificationToUser(userId: string, notification: unknown) {
    this.server?.to(`user:${userId}`).emit('notification', notification);
  }
  sendNotificationToMultipleUsers(userIds: string[], notification: unknown) {
    userIds.forEach((id) => this.sendNotificationToUser(id, notification));
  }
  isUserOnline(userId: string) {
    return this.getUserConnectionsCount(userId) > 0;
  }
  getOnlineUsersCount() {
    return this.userSockets.size;
  }
  getUserConnectionsCount(userId: string) {
    return this.userSockets.get(userId)?.size || 0;
  }
}
