import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Listing } from './listing.entity';
import { DialogMessage } from './dialog-message.entity';

/** Диалог покупателя с продавцом по конкретному объявлению. */
@Entity('dialogs')
@Unique(['listing', 'buyer'])
export class Dialog {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Listing, { onDelete: 'CASCADE' })
  @JoinColumn()
  listing: Listing;

  @Index()
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  buyer: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  seller: User;

  @OneToMany(() => DialogMessage, (message) => message.dialog)
  messages: DialogMessage[];

  @Column('int', { default: 0 })
  messagesCount: number;

  @CreateDateColumn()
  createdAt: Date;

  /** Обновляется при каждом новом сообщении — для сортировки списка диалогов */
  @UpdateDateColumn()
  updatedAt: Date;
}
