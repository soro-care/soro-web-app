import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthRequest } from '../../../common/auth.types';
@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (context.switchToHttp().getRequest<AuthRequest>().user?.role !== 'SUPERADMIN') {
      throw new ForbiddenException('Super administrator access required');
    }
    return true;
  }
}
