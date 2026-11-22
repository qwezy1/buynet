import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateListingDto } from './create-listing.dto';

export class UpdateListingDto extends PartialType(CreateListingDto) {
  /** Активность объявления (снять с публикации / вернуть) */
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
