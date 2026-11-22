import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Listing } from './listing.entity';

/** Фотография объявления; первая по sort дублируется в listing.imageUrl как обложка. */
@Entity('listing_images')
export class ListingImage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('text')
  url: string;

  /** Порядок в галерее */
  @Column('int', { default: 0 })
  sort: number;

  @ManyToOne(() => Listing, (listing) => listing.images, { onDelete: 'CASCADE' })
  @JoinColumn()
  listing: Listing;
}
