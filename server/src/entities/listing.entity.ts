import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Category } from './category.entity';
import { ListingImage } from './listing-image.entity';

@Entity('listings')
export class Listing {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  title: string;

  @Column('text')
  description: string;

  @Column('int')
  price: number;

  @Index()
  @Column()
  city: string;

  /** Обложка: первая из images либо внешняя ссылка */
  @Column('text', { nullable: true })
  imageUrl: string | null;

  @OneToMany(() => ListingImage, (image) => image.listing, { cascade: true })
  images: ListingImage[];

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: 0 })
  views: number;

  @ManyToOne(() => Category, (category) => category.listings, { eager: true })
  @JoinColumn()
  category: Category;

  @ManyToOne(() => User, (user) => user.listings, { eager: true })
  @JoinColumn()
  author: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
