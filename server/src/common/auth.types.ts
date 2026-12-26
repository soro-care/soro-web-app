import type { UserRole } from '@prisma/client';
import type { Request } from 'express';
export interface AuthUser {
  id: string;
  userId: string;
  email: string;
  role: UserRole;
}
export interface AuthRequest extends Request {
  user: AuthUser;
}
export interface AccessPayload {
  userId: string;
  role?: UserRole;
  purpose?: string;
}
