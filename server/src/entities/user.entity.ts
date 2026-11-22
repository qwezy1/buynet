import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Listing } from './listing.entity';

export type UserRole = 'user' | 'admin';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Column()
  name: string;

  @Column()
  passwordHash: string;

  /** Телефон для связи с продавцом (необязательный) */
  @Column('varchar', { nullable: true })
  phone: string | null;

  /** user | admin; varchar вместо enum — переносимо между Postgres и sql.js */
  @Column('varchar', { default: 'user' })
  role: UserRole;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Listing, (listing) => listing.author)
  listings: Listing[];
}
