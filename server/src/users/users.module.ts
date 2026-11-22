import {
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { User } from '../entities/user.entity';
import { Listing } from '../entities/listing.entity';
import { Favorite } from '../entities/favorite.entity';
import { Dialog } from '../entities/dialog.entity';
import { DialogMessage } from '../entities/dialog-message.entity';
import { CurrentUser, Public } from '../auth/jwt-auth.guard';
import { ListingsModule } from '../listings/listings.module';
import { ListingsService } from '../listings/listings.service';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Matches(/^[\d+\-() ]{5,20}$/, {
    message: 'Телефон: цифры, пробелы, + - ( ) — от 5 до 20 символов',
  })
  phone?: string;
}

export class ChangePasswordDto {
  @IsString()
  currentPassword: string;

  @IsString()
  @MinLength(6, { message: 'Новый пароль — минимум 6 символов' })
  @MaxLength(100)
  newPassword: string;
}

export class DeleteAccountDto {
  @IsString()
  password: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Listing)
    private readonly listings: Repository<Listing>,
    @InjectRepository(Favorite)
    private readonly favorites: Repository<Favorite>,
    @InjectRepository(Dialog)
    private readonly dialogs: Repository<Dialog>,
    @InjectRepository(DialogMessage)
    private readonly dialogMessages: Repository<DialogMessage>,
    private readonly listingsService: ListingsService,
  ) {}

  serialize(user: User) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  async me(userId: number) {
    const user = await this.requireUser(userId);
    return this.serialize(user);
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const user = await this.requireUser(userId);
    if (dto.name !== undefined) user.name = dto.name;
    if (dto.phone !== undefined) user.phone = dto.phone || null;
    return this.serialize(await this.users.save(user));
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.requireUser(userId);
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new UnauthorizedException('Неверный текущий пароль');
    }
    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.users.save(user);
    return { ok: true };
  }

  /** Удаление аккаунта со всеми объявлениями, избранным и диалогами. */
  async deleteAccount(userId: number, password: string) {
    const user = await this.requireUser(userId);
    if (!(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Неверный пароль');
    }

    // Диалоги пользователя и их сообщения (каскаду БД не доверяем — sql.js)
    const userDialogs = await this.dialogs
      .createQueryBuilder('dialog')
      .leftJoin('dialog.buyer', 'buyer')
      .leftJoin('dialog.seller', 'seller')
      .where('buyer.id = :userId OR seller.id = :userId', { userId })
      .getMany();
    for (const dialog of userDialogs) {
      await this.dialogMessages.delete({ dialog: { id: dialog.id } });
    }
    await this.dialogs.remove(userDialogs);

    await this.favorites.delete({ user: { id: userId } });

    const userListings = await this.listings.find({
      where: { author: { id: userId } },
    });
    for (const listing of userListings) {
      await this.listingsService.removeListing(listing.id);
    }

    await this.users.delete(userId);
    return { ok: true };
  }

  /** Публичная страница продавца: профиль + активные объявления. */
  async publicProfile(id: number) {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    const listings = await this.listings.find({
      where: { author: { id }, isActive: true },
      order: { createdAt: 'DESC' },
      take: 50,
    });
    return {
      user: {
        id: user.id,
        name: user.name,
        createdAt: user.createdAt,
        listingsCount: listings.length,
      },
      listings: listings.map((l) => this.listingsService.serialize(l)),
    };
  }

  private async requireUser(id: number) {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    return user;
  }
}

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  me(@CurrentUser() user: { sub: number }) {
    return this.usersService.me(user.sub);
  }

  @Patch('me')
  update(@CurrentUser() user: { sub: number }, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.sub, dto);
  }

  @Post('me/password')
  changePassword(
    @CurrentUser() user: { sub: number },
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(user.sub, dto);
  }

  @Delete('me')
  remove(@CurrentUser() user: { sub: number }, @Body() dto: DeleteAccountDto) {
    return this.usersService.deleteAccount(user.sub, dto.password);
  }

  /** Публичный профиль продавца */
  @Public()
  @Get(':id')
  profile(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.publicProfile(id);
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Listing, Favorite, Dialog, DialogMessage]),
    ListingsModule,
  ],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
