import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Dialog } from './dialog.entity';
import { User } from './user.entity';

@Entity('dialog_messages')
export class DialogMessage {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @ManyToOne(() => Dialog, (dialog) => dialog.messages, { onDelete: 'CASCADE' })
  @JoinColumn()
  dialog: Dialog;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  sender: User;

  @Column('text')
  text: string;

  /** Прочитано ли вторым участником диалога */
  @Column({ default: false })
  isRead: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
