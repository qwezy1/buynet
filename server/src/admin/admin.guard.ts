import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

/**
 * Проверяет роль пользователя. Глобальный JwtAuthGuard уже
 * положил payload токена ({ sub, email }) в request.user.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const request = ctx.switchToHttp().getRequest();
    const payload = request.user as { sub: number } | undefined;
    if (!payload) throw new ForbiddenException('Требуется авторизация');

    const user = await this.users.findOne({ where: { id: payload.sub } });
    if (!user || user.role !== 'admin') {
      throw new ForbiddenException('Доступ только для администратора');
    }
    request.adminUser = user;
    return true;
  }
}
