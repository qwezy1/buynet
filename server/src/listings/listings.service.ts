import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Listing } from '../entities/listing.entity';
import { Category } from '../entities/category.entity';
import { ListingImage } from '../entities/listing-image.entity';
import { Favorite } from '../entities/favorite.entity';
import { Dialog } from '../entities/dialog.entity';
import { DialogMessage } from '../entities/dialog-message.entity';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { QueryListingsDto } from './dto/query-listings.dto';

@Injectable()
export class ListingsService {
  constructor(
    @InjectRepository(Listing)
    private readonly listings: Repository<Listing>,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(ListingImage)
    private readonly images: Repository<ListingImage>,
    @InjectRepository(Favorite)
    private readonly favorites: Repository<Favorite>,
  ) {}

  async search(query: QueryListingsDto) {
    const qb = this.listings
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.category', 'category')
      .leftJoinAndSelect('listing.author', 'author')
      .where('listing.isActive = :active', { active: true });

    // LOWER(...) LIKE — переносимо между Postgres и SQLite (локальная разработка)
    if (query.ids) {
      const ids = query.ids
        .split(',')
        .map((s) => parseInt(s.trim(), 10))
        .filter((n) => Number.isInteger(n) && n > 0);
      if (ids.length === 0) {
        return { items: [], total: 0, page: 1, pages: 1 };
      }
      qb.andWhere('listing.id IN (:...ids)', { ids });
    }
    if (query.q) {
      qb.andWhere(
        '(LOWER(listing.title) LIKE :q OR LOWER(listing.description) LIKE :q)',
        { q: `%${query.q.toLowerCase()}%` },
      );
    }
    if (query.categoryId) {
      qb.andWhere('category.id = :categoryId', { categoryId: query.categoryId });
    }
    if (query.city) {
      qb.andWhere('LOWER(listing.city) LIKE :city', {
        city: `%${query.city.toLowerCase()}%`,
      });
    }
    if (query.minPrice != null) {
      qb.andWhere('listing.price >= :minPrice', { minPrice: query.minPrice });
    }
    if (query.maxPrice != null) {
      qb.andWhere('listing.price <= :maxPrice', { maxPrice: query.maxPrice });
    }
    if (query.hasPhoto) {
      qb.andWhere('listing.imageUrl IS NOT NULL');
    }

    switch (query.sort) {
      case 'oldest':
        qb.orderBy('listing.createdAt', 'ASC');
        break;
      case 'price_asc':
        qb.orderBy('listing.price', 'ASC');
        break;
      case 'price_desc':
        qb.orderBy('listing.price', 'DESC');
        break;
      default:
        qb.orderBy('listing.createdAt', 'DESC');
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    qb.skip((page - 1) * limit).take(limit);

    const [items, total] = await qb.getManyAndCount();
    return {
      items: items.map((l) => this.serialize(l)),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /** Публичное открытие карточки: инкремент просмотров + выдача. */
  async findOne(id: number) {
    await this.listings.increment({ id }, 'views', 1);
    return this.getRaw(id);
  }

  /** Без инкремента просмотров — для служебных вызовов (create/update). */
  private async getRaw(id: number) {
    const listing = await this.listings.findOne({
      where: { id },
      relations: { images: true },
    });
    if (!listing) throw new NotFoundException('Объявление не найдено');
    const favoritesCount = await this.favorites.count({
      where: { listing: { id } },
    });
    return this.serialize(listing, { detailed: true, favoritesCount });
  }

  /** Контакт продавца: показывается по кнопке «Показать телефон». */
  async contact(id: number) {
    const listing = await this.listings.findOne({ where: { id } });
    if (!listing) throw new NotFoundException('Объявление не найдено');
    const author = listing.author;
    const activeListings = await this.listings.count({
      where: { author: { id: author.id }, isActive: true },
    });
    return {
      id: author.id,
      name: author.name,
      phone: author.phone,
      createdAt: author.createdAt,
      activeListings,
    };
  }

  async findMine(userId: number, page = 1, limit = 10) {
    const [items, total] = await this.listings.findAndCount({
      where: { author: { id: userId } },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return {
      items: items.map((l) => this.serialize(l)),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /** Похожие: та же категория, кроме самого объявления. */
  async similar(id: number, limit = 4) {
    const listing = await this.listings.findOne({ where: { id } });
    if (!listing) throw new NotFoundException('Объявление не найдено');
    const items = await this.listings
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.category', 'category')
      .leftJoinAndSelect('listing.author', 'author')
      .where('listing.isActive = :active', { active: true })
      .andWhere('listing.id != :id', { id })
      .andWhere('category.id = :categoryId', {
        categoryId: listing.category.id,
      })
      .orderBy('listing.createdAt', 'DESC')
      .take(limit)
      .getMany();
    return items.map((l) => this.serialize(l));
  }

  async create(userId: number, dto: CreateListingDto) {
    const category = await this.categories.findOne({
      where: { id: dto.categoryId },
    });
    if (!category) throw new NotFoundException('Категория не найдена');

    const { imageUrls, ...fields } = dto;
    const listing = await this.listings.save(
      this.listings.create({
        ...fields,
        imageUrl: imageUrls?.[0] ?? dto.imageUrl ?? null,
        category,
        author: { id: userId } as any,
      }),
    );
    await this.replaceImages(listing.id, imageUrls ?? []);
    return this.getRaw(listing.id);
  }

  async update(userId: number, id: number, dto: UpdateListingDto) {
    const listing = await this.listings.findOne({ where: { id } });
    if (!listing) throw new NotFoundException('Объявление не найдено');
    this.assertOwner(listing, userId);

    if (dto.categoryId) {
      const category = await this.categories.findOne({
        where: { id: dto.categoryId },
      });
      if (!category) throw new NotFoundException('Категория не найдена');
      listing.category = category;
    }
    const { imageUrls, ...fields } = dto;
    Object.assign(listing, { ...fields, categoryId: undefined });

    // Передали массив фото (в т.ч. пустой) — пересобираем галерею и обложку
    if (imageUrls !== undefined) {
      listing.imageUrl = imageUrls[0] ?? dto.imageUrl ?? null;
      await this.replaceImages(id, imageUrls);
    }

    await this.listings.save(listing);
    return this.getRaw(id);
  }

  async remove(userId: number, id: number) {
    const listing = await this.listings.findOne({ where: { id } });
    if (!listing) throw new NotFoundException('Объявление не найдено');
    this.assertOwner(listing, userId);
    await this.removeListing(id);
    return { ok: true };
  }

  /** Удаление вместе с зависимыми записями (FK-каскаду не доверяем — sql.js). */
  async removeListing(id: number) {
    await this.images.delete({ listing: { id } });
    await this.favorites.delete({ listing: { id } });
    const dialogIds = (
      await this.listings.manager.find(Dialog, {
        where: { listing: { id } },
        select: { id: true },
      })
    ).map((d) => d.id);
    if (dialogIds.length > 0) {
      await this.listings.manager.delete(DialogMessage, {
        dialog: { id: In(dialogIds) },
      });
      await this.listings.manager.delete(Dialog, { id: In(dialogIds) });
    }
    await this.listings.delete(id);
  }

  private async replaceImages(listingId: number, urls: string[]) {
    await this.images.delete({ listing: { id: listingId } });
    if (urls.length > 0) {
      await this.images.save(
        urls.map((url, i) =>
          this.images.create({ url, sort: i, listing: { id: listingId } as any }),
        ),
      );
    }
  }

  private assertOwner(listing: Listing, userId: number) {
    if (listing.author.id !== userId) {
      throw new ForbiddenException('Можно изменять только свои объявления');
    }
  }

  serialize(
    l: Listing,
    extra: { detailed?: boolean; favoritesCount?: number } = {},
  ) {
    const base = {
      id: l.id,
      title: l.title,
      description: l.description,
      price: l.price,
      city: l.city,
      imageUrl: l.imageUrl,
      isActive: l.isActive,
      views: l.views,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
      category: l.category
        ? { id: l.category.id, slug: l.category.slug, name: l.category.name }
        : null,
      author: l.author ? { id: l.author.id, name: l.author.name } : null,
    };
    if (!extra.detailed) return base;
    const images = (l.images ?? [])
      .slice()
      .sort((a, b) => a.sort - b.sort)
      .map((img) => img.url);
    return {
      ...base,
      images: images.length > 0 ? images : l.imageUrl ? [l.imageUrl] : [],
      favoritesCount: extra.favoritesCount ?? 0,
    };
  }
}
