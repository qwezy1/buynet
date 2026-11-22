import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getCategories, uploadImages } from '@/lib/api';
import type { Category, CreateListingPayload, Listing } from '@/types';

const MAX_IMAGES = 8;

interface Props {
  /** Заполнение формы при редактировании */
  initial?: Listing;
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (payload: CreateListingPayload) => void;
}

export function ListingForm({ initial, submitting, error, submitLabel, onSubmit }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [city, setCity] = useState(initial?.city ?? '');
  const [categoryId, setCategoryId] = useState(
    initial?.category ? String(initial.category.id) : '',
  );
  const [images, setImages] = useState<string[]>(
    initial?.images?.length
      ? initial.images
      : initial?.imageUrl
        ? [initial.imageUrl]
        : [],
  );
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const onFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setLocalError(null);
    const room = MAX_IMAGES - images.length;
    const files = Array.from(list).slice(0, room);
    if (files.length === 0) {
      setLocalError(`Максимум ${MAX_IMAGES} фотографий`);
      return;
    }
    setUploading(true);
    try {
      const urls = await uploadImages(files);
      setImages((prev) => [...prev, ...urls].slice(0, MAX_IMAGES));
    } catch (err: any) {
      setLocalError(err.message ?? 'Не удалось загрузить фото');
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const removeImage = (url: string) => {
    setImages((prev) => prev.filter((u) => u !== url));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const priceNum = Number(price);
    if (!categoryId) {
      setLocalError('Выберите категорию');
      return;
    }
    if (!Number.isInteger(priceNum) || priceNum < 0) {
      setLocalError('Укажите корректную цену (целое число от 0)');
      return;
    }

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      price: priceNum,
      city: city.trim(),
      categoryId: Number(categoryId),
      imageUrls: images,
    });
  };

  const shownError = localError ?? error;

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5 rounded-2xl border bg-card p-6">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Заголовок *</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Например: Продаю велосипед"
          required
          minLength={3}
          maxLength={120}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Описание *</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Состояние, комплектация, причина продажи…"
          required
          minLength={10}
          maxLength={5000}
          rows={5}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="price">Цена, ₽ *</Label>
          <Input
            id="price"
            type="number"
            min={0}
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="city">Город *</Label>
          <Input
            id="city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Москва"
            required
            maxLength={80}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Категория *</Label>
        <Select value={categoryId} onValueChange={setCategoryId} required>
          <SelectTrigger aria-label="Категория">
            <SelectValue placeholder="Выберите категорию" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label>
          Фотографии{' '}
          <span className="font-normal text-muted-foreground">
            (до {MAX_IMAGES}, первая станет обложкой)
          </span>
        </Label>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {images.map((url, i) => (
            <div
              key={url}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border bg-muted"
            >
              <img src={url} alt={`Фото ${i + 1}`} className="h-full w-full object-cover" />
              {i === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded-md bg-background/90 px-1.5 py-0.5 text-[10px] font-semibold">
                  Обложка
                </span>
              )}
              <button
                type="button"
                onClick={() => removeImage(url)}
                aria-label={`Удалить фото ${i + 1}`}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-background/90 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
          {images.length < MAX_IMAGES && (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
              {uploading ? 'Загрузка…' : 'Добавить'}
            </button>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>

      {shownError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {shownError}
        </p>
      )}

      <Button type="submit" size="lg" disabled={submitting || uploading}>
        {submitting ? 'Подождите…' : submitLabel}
      </Button>
    </form>
  );
}
