import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Module,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsBoolean, IsIn } from 'class-validator';
import { User, UserRole } from '../entities/user.entity';
import { Listing } from '../entities/listing.entity';
import { Category } from '../entities/category.entity';
import { Favorite } from '../entities/favorite.entity';
import { Dialog } from '../entities/dialog.entity';
import { DialogMessage } from '../entities/dialog-message.entity';
import { CurrentUser } from '../auth/jwt-auth.guard';
import { ListingsModule } from '../listings/listings.module';
import { ListingsService } from '../listings/listings.service';
import { AdminGuard } from './admin.guard';

export class SetRoleDto {
  @IsIn(['user', 'admin'])
  role: UserRole;
}

export class SetActiveDto {
  @IsBoolean()
  isActive: boolean;
}

@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Listing)
    private readonly listings: Repository<Listing>,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(Favorite)
    private readonly favorites: Repository<Favorite>,
    @InjectRepository(Dialog)
    private readonly dialogs: Repository<Dialog>,
    @InjectRepository(DialogMessage)
    private readonly dialogMessages: Repository<DialogMessage>,
    private readonly listingsService: ListingsService,
  ) {}

  /** Сводная статистика площадки для админ-панели. */
  @Get('stats')
  async stats() {
    const [users, listings, activeListings, favorites, dialogs, messages] =
      await Promise.all([
        this.users.count(),
        this.listings.count(),
        this.listings.count({ where: { isActive: true } }),
        this.favorites.count(),
        this.dialogs.count(),
        this.dialogMessages.count(),
      ]);

    const byCategory = await this.categories
      .createQueryBuilder('category')
      .leftJoin('category.listings', 'listing')
      .select('category.name', 'name')
      .addSelect('COUNT(listing.id)', 'count')
      .groupBy('category.id')
      .orderBy('count', 'DESC')
      .getRawMany();

    return {
      users,
      listings,
      activeListings,
      favorites,
      dialogs,
      messages,
      byCategory: byCategory.map((r) => ({
        name: r.name,
        count: Number(r.count),
      })),
    };
  }

  @Get('users')
  async usersList(@Query('q') q?: string, @Query('page') page?: string) {
    const pageNum = Math.max(1, parseInt(page ?? '1', 10) || 1);
    const limit = 10;
    const qb = this.users
      .createQueryBuilder('user')
      .leftJoin('user.listings', 'listing')
      .select('user.id', 'id')
      .addSelect('user.email', 'email')
      .addSelect('user.name', 'name')
      .addSelect('user.role', 'role')
      .addSelect('user.createdAt', 'createdAt')
      .addSelect('COUNT(listing.id)', 'listingsCount')
      .groupBy('user.id')
      .orderBy('user.createdAt', 'DESC')
      .offset((pageNum - 1) * limit)
      .limit(limit);

    if (q) {
      qb.where('LOWER(user.email) LIKE :q OR LOWER(user.name) LIKE :q', {
        q: `%${q.toLowerCase()}%`,
      });
    }

    const [rows, total] = await Promise.all([
      qb.getRawMany(),
      this.users
        .createQueryBuilder('user')
        .where(q ? 'LOWER(user.email) LIKE :q OR LOWER(user.name) LIKE :q' : '1=1', {
          q: `%${(q ?? '').toLowerCase()}%`,
        })
        .getCount(),
    ]);

    return {
      items: rows.map((r) => ({ ...r, listingsCount: Number(r.listingsCount) })),
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /** Смена роли пользователя; свою роль менять нельзя. */
  @Patch('users/:id')
  async setRole(
    @CurrentUser() admin: { sub: number },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetRoleDto,
  ) {
    if (id === admin.sub) {
      throw new BadRequestException('Нельзя менять роль самому себе');
    }
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    user.role = dto.role;
    await this.users.save(user);
    return { ok: true, role: user.role };
  }

  @Get('listings')
  async listingsList(@Query('q') q?: string, @Query('page') page?: string) {
    const pageNum = Math.max(1, parseInt(page ?? '1', 10) || 1);
    const limit = 10;
    const qb = this.listings
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.category', 'category')
      .leftJoinAndSelect('listing.author', 'author')
      .orderBy('listing.createdAt', 'DESC')
      .skip((pageNum - 1) * limit)
      .take(limit);

    if (q) {
      qb.where('LOWER(listing.title) LIKE :q', { q: `%${q.toLowerCase()}%` });
    }

    const [items, total] = await qb.getManyAndCount();
    return {
      items: items.map((l) => this.listingsService.serialize(l)),
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /** Снять с публикации / вернуть любое объявление. */
  @Patch('listings/:id')
  async setActive(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetActiveDto,
  ) {
    const listing = await this.listings.findOne({ where: { id } });
    if (!listing) throw new NotFoundException('Объявление не найдено');
    listing.isActive = dto.isActive;
    await this.listings.save(listing);
    return { ok: true, isActive: listing.isActive };
  }

  @Delete('listings/:id')
  async removeListing(@Param('id', ParseIntPipe) id: number) {
    const listing = await this.listings.findOne({ where: { id } });
    if (!listing) throw new NotFoundException('Объявление не найдено');
    await this.listingsService.removeListing(id);
    return { ok: true };
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Listing, Category, Favorite, Dialog, DialogMessage]),
    ListingsModule,
  ],
  controllers: [AdminController],
  providers: [AdminGuard],
})
export class AdminModule {}
