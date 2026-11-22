import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsInt, IsString, MaxLength, MinLength } from 'class-validator';
import { Type } from 'class-transformer';
import { Dialog } from '../entities/dialog.entity';
import { DialogMessage } from '../entities/dialog-message.entity';
import { Listing } from '../entities/listing.entity';
import { CurrentUser } from '../auth/jwt-auth.guard';

export class CreateDialogDto {
  @Type(() => Number)
  @IsInt()
  listingId: number;
}

export class SendMessageDto {
  @IsString()
  @MinLength(1, { message: 'Сообщение не должно быть пустым' })
  @MaxLength(2000)
  text: string;
}

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Dialog)
    private readonly dialogs: Repository<Dialog>,
    @InjectRepository(DialogMessage)
    private readonly messages: Repository<DialogMessage>,
    @InjectRepository(Listing)
    private readonly listings: Repository<Listing>,
  ) {}

  /** Найти или создать диалог покупателя с продавцом по объявлению. */
  async openByListing(userId: number, listingId: number) {
    const listing = await this.listings.findOne({ where: { id: listingId } });
    if (!listing) throw new NotFoundException('Объявление не найдено');
    if (listing.author.id === userId) {
      throw new BadRequestException('Нельзя написать самому себе');
    }

    let dialog = await this.dialogs.findOne({
      where: { listing: { id: listingId }, buyer: { id: userId } },
      relations: { listing: true, buyer: true, seller: true },
    });
    if (!dialog) {
      dialog = await this.dialogs.save(
        this.dialogs.create({
          listing: { id: listingId } as any,
          buyer: { id: userId } as any,
          seller: { id: listing.author.id } as any,
        }),
      );
      dialog = (await this.dialogs.findOne({
        where: { id: dialog.id },
        relations: { listing: true, buyer: true, seller: true },
      }))!;
    }
    return this.serializeDialog(dialog, userId);
  }

  /** Список диалогов пользователя (и как покупателя, и как продавца). */
  async myDialogs(userId: number) {
    const rows = await this.dialogs
      .createQueryBuilder('dialog')
      .leftJoinAndSelect('dialog.listing', 'listing')
      .leftJoinAndSelect('dialog.buyer', 'buyer')
      .leftJoinAndSelect('dialog.seller', 'seller')
      .where('buyer.id = :userId OR seller.id = :userId', { userId })
      .orderBy('dialog.updatedAt', 'DESC')
      .getMany();
    return Promise.all(rows.map((d) => this.serializeDialog(d, userId)));
  }

  async getDialog(userId: number, dialogId: number) {
    const dialog = await this.findParticipant(dialogId, userId);
    return this.serializeDialog(dialog, userId);
  }

  /** Сообщения диалога; входящие помечаются прочитанными. */
  async getMessages(userId: number, dialogId: number) {
    await this.findParticipant(dialogId, userId);
    await this.messages
      .createQueryBuilder()
      .update()
      .set({ isRead: true })
      .where('dialogId = :dialogId AND senderId != :userId AND isRead = :read', {
        dialogId,
        userId,
        read: false,
      })
      .execute();

    const rows = await this.messages.find({
      where: { dialog: { id: dialogId } },
      relations: { sender: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return rows.map((m) => this.serializeMessage(m, userId));
  }

  async sendMessage(userId: number, dialogId: number, text: string) {
    const dialog = await this.findParticipant(dialogId, userId);
    const message = await this.messages.save(
      this.messages.create({
        dialog: { id: dialogId } as any,
        sender: { id: userId } as any,
        text,
      }),
    );
    // Поднимаем диалог в списке и обновляем счётчик
    dialog.messagesCount += 1;
    dialog.updatedAt = new Date();
    await this.dialogs.save(dialog);
    // message.sender здесь — { id: userId }, для serializeMessage этого достаточно
    return this.serializeMessage(message, userId);
  }

  /** Суммарное число непрочитанных — для бейджа в шапке сайта. */
  async unreadTotal(userId: number) {
    const raw = await this.messages
      .createQueryBuilder('message')
      .innerJoin('message.dialog', 'dialog')
      .where('(dialog.buyerId = :userId OR dialog.sellerId = :userId)', { userId })
      .andWhere('message.senderId != :userId', { userId })
      .andWhere('message.isRead = :read', { read: false })
      .getCount();
    return { unread: raw };
  }

  private async findParticipant(dialogId: number, userId: number) {
    const dialog = await this.dialogs.findOne({
      where: { id: dialogId },
      relations: { listing: true, buyer: true, seller: true },
    });
    if (!dialog) throw new NotFoundException('Диалог не найден');
    if (dialog.buyer.id !== userId && dialog.seller.id !== userId) {
      throw new ForbiddenException('Это чужой диалог');
    }
    return dialog;
  }

  private async serializeDialog(dialog: Dialog, userId: number) {
    const other = dialog.buyer.id === userId ? dialog.seller : dialog.buyer;
    const last = await this.messages.findOne({
      where: { dialog: { id: dialog.id } },
      relations: { sender: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    const unread = await this.messages
      .createQueryBuilder('message')
      .where('message.dialogId = :dialogId', { dialogId: dialog.id })
      .andWhere('message.senderId != :userId', { userId })
      .andWhere('message.isRead = :read', { read: false })
      .getCount();
    return {
      id: dialog.id,
      updatedAt: dialog.updatedAt,
      listing: dialog.listing
        ? {
            id: dialog.listing.id,
            title: dialog.listing.title,
            imageUrl: dialog.listing.imageUrl,
          }
        : null,
      other: { id: other.id, name: other.name },
      isSeller: dialog.seller.id === userId,
      lastMessage: last
        ? {
            text: last.text,
            createdAt: last.createdAt,
            mine: last.sender.id === userId,
          }
        : null,
      unread,
    };
  }

  private serializeMessage(m: DialogMessage, userId: number) {
    return {
      id: m.id,
      text: m.text,
      createdAt: m.createdAt,
      mine: m.sender.id === userId,
      isRead: m.isRead,
    };
  }
}

@Controller('dialogs')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  /** Открыть (или создать) диалог по объявлению */
  @Post()
  open(@CurrentUser() user: { sub: number }, @Body() dto: CreateDialogDto) {
    return this.messagesService.openByListing(user.sub, dto.listingId);
  }

  @Get()
  list(@CurrentUser() user: { sub: number }) {
    return this.messagesService.myDialogs(user.sub);
  }

  /** Число непрочитанных сообщений (для бейджа в шапке) */
  @Get('unread')
  unread(@CurrentUser() user: { sub: number }) {
    return this.messagesService.unreadTotal(user.sub);
  }

  @Get(':id')
  dialog(@CurrentUser() user: { sub: number }, @Param('id', ParseIntPipe) id: number) {
    return this.messagesService.getDialog(user.sub, id);
  }

  @Get(':id/messages')
  messages(@CurrentUser() user: { sub: number }, @Param('id', ParseIntPipe) id: number) {
    return this.messagesService.getMessages(user.sub, id);
  }

  @Post(':id/messages')
  send(
    @CurrentUser() user: { sub: number },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SendMessageDto,
  ) {
    return this.messagesService.sendMessage(user.sub, id, dto.text);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Dialog, DialogMessage, Listing])],
  controllers: [MessagesController],
  providers: [MessagesService],
})
export class MessagesModule {}
