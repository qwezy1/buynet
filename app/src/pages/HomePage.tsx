import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ListingCard } from '@/components/ListingCard';
import { CategoryTiles } from '@/components/CategoryTiles';
import { getCategories, searchListings } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { useRecent } from '@/hooks/use-recent';
import type { Category, Listing, ListingQuery, SearchResult } from '@/types';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'oldest', label: 'Сначала старые' },
  { value: 'price_asc', label: 'Сначала дешевле' },
  { value: 'price_desc', label: 'Сначала дороже' },
] as const;

/* ---------- Вход hero: маски слов заголовка ---------- */

function MaskedWords({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((word, i) => (
        <span key={i} className="hero-word-mask" aria-hidden="true">
          <span className="hero-word" style={{ animationDelay: `${0.1 + i * 0.06}s` }}>
            {word}
            {i < text.split(' ').length - 1 ? ' ' : ''}
          </span>
        </span>
      ))}
      <span className="sr-only">{text}</span>
    </>
  );
}

/* ---------- Момент 1: стейтмент загорается слово за словом ---------- */

function WordHighlight({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1);
      return;
    }
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight;
        const start = vh * 0.88;
        const end = vh * 0.35;
        const p = (start - rect.top) / (start - end + rect.height * 0.4);
        setProgress(Math.min(1, Math.max(0, p)));
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const words = text.split(' ');
  const lit = Math.round(progress * words.length);

  return (
    <p
      ref={ref}
      className="font-display max-w-4xl text-3xl leading-[1.25] sm:text-4xl sm:leading-[1.22]"
    >
      {words.map((w, i) => (
        <span
          key={i}
          className="word-hl"
          style={{ color: i < lit ? 'hsl(var(--foreground))' : 'hsl(var(--foreground) / 0.2)' }}
        >
          {w}
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}

/* ---------- Момент 2: шаги, панель прилипает, кадр меняется кроссфейдом ---------- */

const CHAPTERS = [
  {
    n: '01',
    title: 'Разместите за минуту',
    text: 'Фотографии, описание, цена и город — объявление появляется в поиске сразу после публикации, без модерационных очередей.',
  },
  {
    n: '02',
    title: 'Договоритесь в чате',
    text: 'Встроенные сообщения без посредников: уточните состояние и комплектацию, а телефон продавец покажет одной кнопкой.',
  },
  {
    n: '03',
    title: 'Встретьтесь и продайте',
    text: 'Осмотрите товар при личной встрече и завершите сделку напрямую — площадка не берёт комиссий с продаж.',
  },
] as const;

function ChapterFrame({ index }: { index: number }) {
  if (index === 1) {
    // Мок чата
    return (
      <div className="flex w-full max-w-sm flex-col gap-2 rounded-2xl border bg-card p-4">
        <div className="max-w-[75%] self-start rounded-2xl bg-secondary px-3.5 py-2 text-sm">
          Здравствуйте! Ещё продаётся?
        </div>
        <div className="max-w-[75%] self-end rounded-2xl bg-primary px-3.5 py-2 text-sm text-primary-foreground">
          Да, актуально. Могу показать сегодня
        </div>
        <div className="max-w-[75%] self-start rounded-2xl bg-secondary px-3.5 py-2 text-sm">
          Отлично, подъеду к семи
        </div>
      </div>
    );
  }
  if (index === 2) {
    // Мок сделки
    return (
      <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border bg-card p-4">
        <div className="zoom-frame aspect-[16/9] rounded-xl bg-muted">
          <div className="flex h-full items-center justify-center font-display text-4xl text-primary/25">
            ✓
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="h-3 w-28 rounded-full bg-foreground/15" />
            <span className="h-3 w-16 rounded-full bg-foreground/10" />
          </div>
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
            Продано
          </span>
        </div>
      </div>
    );
  }
  // Мок формы публикации
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border bg-card p-4">
      <span className="h-9 w-full rounded-lg border bg-background" />
      <div className="flex gap-2">
        <span className="aspect-square w-14 rounded-lg border border-dashed bg-background" />
        <span className="aspect-square w-14 rounded-lg bg-muted" />
        <span className="aspect-square w-14 rounded-lg bg-muted" />
      </div>
      <span className="h-9 w-24 rounded-lg bg-primary" />
    </div>
  );
}

function PinnedChapters() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            setActive(idx);
          }
        });
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    );
    refs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="wrap-page grid gap-10 py-20 sm:py-28 lg:grid-cols-2" aria-labelledby="how-h">
      <div className="lg:sticky lg:top-24 lg:h-fit">
        <p className="text-sm font-medium text-muted-foreground">Как это работает</p>
        <h2 id="how-h" className="font-display mt-3 text-3xl sm:text-4xl">
          Три шага до продажи
        </h2>
        <div className="relative mt-8 hidden min-h-64 items-center justify-center rounded-[20px] border bg-secondary/60 p-8 lg:flex">
          {CHAPTERS.map((c, i) => (
            <div
              key={c.n}
              className="chapter-frame absolute inset-0 flex items-center justify-center p-8"
              style={{ opacity: active === i ? 1 : 0, pointerEvents: 'none' }}
              aria-hidden={active !== i}
            >
              <ChapterFrame index={i} />
            </div>
          ))}
        </div>
        <div className="mt-4 hidden gap-1.5 lg:flex" aria-hidden="true">
          {CHAPTERS.map((c, i) => (
            <span
              key={c.n}
              className={`chapter-dot h-1.5 rounded-full ${
                active === i ? 'w-8 bg-primary' : 'w-4 bg-foreground/15'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col">
        {CHAPTERS.map((c, i) => (
          <div
            key={c.n}
            data-index={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="flex min-h-0 flex-col justify-center border-b py-10 last:border-b-0 lg:min-h-[60vh] lg:py-0"
          >
            <span className="font-display text-sm text-primary">{c.n}</span>
            <h3 className="font-display mt-2 text-2xl sm:text-3xl">{c.title}</h3>
            <p className="mt-3 max-w-md text-muted-foreground">{c.text}</p>
            <div className="mt-6 lg:hidden">
              <ChapterFrame index={i} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Правая колонка hero: фрагмент интерфейса ---------- */

function HeroVisual({ items, loading, total }: { items: Listing[]; loading: boolean; total: number | null }) {
  const preview = items.slice(0, 4);
  return (
    <div className="relative">
      <div className="hero-settle overflow-hidden rounded-[20px] border bg-card shadow-[0_24px_60px_-32px_rgb(20_32_28/0.35)]">
        <div className="flex items-center gap-1.5 border-b px-4 py-3" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="ml-3 text-xs text-muted-foreground">buynet.local</span>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          {loading || preview.length === 0
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                  <Skeleton className="h-3 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              ))
            : preview.map((l) => (
                <Link
                  key={l.id}
                  to={`/listing/${l.id}`}
                  className="group/card flex flex-col gap-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  tabIndex={-1}
                >
                  <div className="zoom-frame aspect-[4/3] rounded-xl bg-muted">
                    {l.imageUrl ? (
                      <img src={l.imageUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center font-display text-2xl text-primary/25">
                        {l.title.charAt(0)}
                      </div>
                    )}
                  </div>
                  <span className="truncate text-sm font-medium">{l.title}</span>
                  <span className="price-text text-sm text-primary">{formatPrice(l.price)}</span>
                </Link>
              ))}
        </div>
      </div>
      {total !== null && (
        <div className="hero-float absolute -bottom-5 left-4 flex items-center gap-3 rounded-xl border bg-card px-4 py-3 shadow-[0_16px_40px_-20px_rgb(20_32_28/0.4)] sm:-left-6">
          <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
          <div className="leading-tight">
            <span className="block font-display text-lg">{total} объявлений</span>
            <span className="block text-xs text-muted-foreground">на площадке прямо сейчас</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Главная ---------- */

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [totalAll, setTotalAll] = useState<number | null>(null);
  const [recentItems, setRecentItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const recentIds = useRecent();

  // Локальное состояние полей (синхронизируется с URL)
  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [city, setCity] = useState(searchParams.get('city') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');

  const categoryId = searchParams.get('categoryId') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const hasPhoto = searchParams.get('hasPhoto') === 'true';
  const page = Number(searchParams.get('page') ?? '1');

  const patchParams = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(patch).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
    // Общий счётчик объявлений для статистики в hero
    searchListings({ limit: 1 })
      .then((res) => setTotalAll(res.total))
      .catch(() => setTotalAll(null));
  }, []);

  // Недавно просмотренные
  useEffect(() => {
    if (recentIds.length === 0) {
      setRecentItems([]);
      return;
    }
    searchListings({ ids: recentIds.join(','), limit: 8 })
      .then((res) => {
        const byId = new Map(res.items.map((l) => [l.id, l]));
        setRecentItems(
          recentIds.map((rid) => byId.get(rid)).filter(Boolean) as Listing[],
        );
      })
      .catch(() => setRecentItems([]));
  }, [recentIds]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const query: ListingQuery = {
      q: searchParams.get('q') || undefined,
      categoryId: searchParams.get('categoryId')
        ? Number(searchParams.get('categoryId'))
        : undefined,
      city: searchParams.get('city') || undefined,
      minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
      maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
      hasPhoto: searchParams.get('hasPhoto') === 'true' ? true : undefined,
      sort: (searchParams.get('sort') as ListingQuery['sort']) || 'newest',
      page,
      limit: 12,
    };
    searchListings(query)
      .then(setResult)
      .catch((err) => setError(err.message ?? 'Не удалось загрузить объявления'))
      .finally(() => setLoading(false));
  }, [searchParams, page]);

  const applyFilters = (e?: React.FormEvent) => {
    e?.preventDefault();
    patchParams({ q, city, minPrice, maxPrice, page: '1' });
  };

  const resetFilters = () => {
    setQ('');
    setCity('');
    setMinPrice('');
    setMaxPrice('');
    setSearchParams(new URLSearchParams());
  };

  const heroItems = result?.items ?? [];

  return (
    <div>
      {/* Hero: split — текст слева, фрагмент интерфейса справа */}
      <section
        className="hero-enter wrap-page grid items-center gap-12 pb-20 pt-12 sm:pt-16 lg:grid-cols-12 lg:pb-24"
        aria-labelledby="hero-h"
      >
        <div className="lg:col-span-5">
          <p
            className="hero-rise flex items-center gap-2 text-sm font-medium text-muted-foreground"
            style={{ animationDelay: '0.05s' }}
          >
            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            {totalAll !== null
              ? `${totalAll} объявлений · ${categories.length} категорий — прямо сейчас`
              : 'Доска объявлений рядом с вами'}
          </p>
          <h1
            id="hero-h"
            className="mt-4 font-display text-4xl leading-[1.08] sm:text-5xl"
            style={{ letterSpacing: '-0.038em' }}
          >
            <MaskedWords text="BuyNet — доска объявлений для людей рядом с вами" />
          </h1>
          <p
            className="hero-rise mt-5 max-w-md text-lg text-muted-foreground"
            style={{ animationDelay: '0.5s' }}
          >
            Электроника, транспорт, недвижимость, услуги и всё остальное.
            Публикуйте бесплатно и договаривайтесь в личном чате.
          </p>
          <form
            onSubmit={applyFilters}
            className="hero-rise mt-7 flex max-w-md gap-2"
            style={{ animationDelay: '0.62s' }}
            role="search"
          >
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Что ищете? Например, велосипед"
              className="h-12 flex-1 text-base"
              aria-label="Поиск по объявлениям"
            />
            <Button type="submit" size="lg" className="h-12 rounded-full px-6">
              <Search className="h-4 w-4" aria-hidden="true" />
              Найти
            </Button>
          </form>
          <div className="hero-rise mt-4" style={{ animationDelay: '0.72s' }}>
            <Button variant="outline" size="lg" asChild className="rounded-full px-6">
              <Link to="/create">Разместить объявление</Link>
            </Button>
          </div>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <HeroVisual items={heroItems} loading={loading} total={totalAll} />
        </div>
      </section>

      {/* Лента: категории, фильтры, объявления */}
      <div id="feed" className="wrap-page scroll-mt-20 pb-8">
        {/* Категории */}
        <section aria-labelledby="cats-h">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="cats-h" className="font-display text-2xl sm:text-3xl">
              Категории
            </h2>
            <button
              type="button"
              onClick={() => patchParams({ categoryId: '', page: '1' })}
              className={`link-draw cursor-pointer text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                categoryId === '' ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Все категории
            </button>
          </div>
          <CategoryTiles
            categories={categories}
            activeId={categoryId}
            onSelect={(id) => patchParams({ categoryId: id, page: '1' })}
          />
        </section>

        {/* Недавно просмотренные */}
        {recentItems.length > 0 && (
          <section aria-label="Вы недавно смотрели" className="mt-10">
            <h2 className="font-display mb-3 text-lg">Вы недавно смотрели</h2>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {recentItems.map((item) => (
                <Link
                  key={item.id}
                  to={`/listing/${item.id}`}
                  className="card-lift flex w-64 shrink-0 items-center gap-3 rounded-2xl border bg-card p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="zoom-frame h-14 w-16 shrink-0 rounded-lg bg-muted">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="price-text text-sm text-primary">{formatPrice(item.price)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Фильтры */}
        <form
          onSubmit={applyFilters}
          className="mt-10 flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-4"
        >
          <div className="flex min-w-40 flex-1 flex-col gap-1.5">
            <Label htmlFor="filter-city">Город</Label>
            <Input
              id="filter-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Любой город"
            />
          </div>
          <div className="flex w-28 flex-col gap-1.5">
            <Label htmlFor="filter-min">Цена от</Label>
            <Input
              id="filter-min"
              type="number"
              min={0}
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="flex w-28 flex-col gap-1.5">
            <Label htmlFor="filter-max">Цена до</Label>
            <Input
              id="filter-max"
              type="number"
              min={0}
              inputMode="numeric"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="∞"
            />
          </div>
          <div className="flex w-48 flex-col gap-1.5">
            <Label>Сортировка</Label>
            <Select value={sort} onValueChange={(v) => patchParams({ sort: v, page: '1' })}>
              <SelectTrigger aria-label="Сортировка">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 pb-2">
            <Checkbox
              id="filter-photo"
              checked={hasPhoto}
              onCheckedChange={(v) =>
                patchParams({ hasPhoto: v === true ? 'true' : '', page: '1' })
              }
            />
            <Label htmlFor="filter-photo" className="cursor-pointer font-normal">
              Только с фото
            </Label>
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="secondary">
              Применить
            </Button>
            <Button type="button" variant="ghost" onClick={resetFilters} aria-label="Сбросить фильтры">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </form>

        {/* Результаты */}
        <section className="mt-8" aria-live="polite" aria-label="Объявления">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-3">
                  <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-16 text-center">
              <p className="font-medium">Не удалось загрузить объявления</p>
              <p className="max-w-md text-sm text-muted-foreground">{error}</p>
              <Button variant="secondary" onClick={() => patchParams({})}>
                Повторить
              </Button>
            </div>
          ) : result && result.items.length > 0 ? (
            <>
              <p className="mb-4 text-sm text-muted-foreground">
                Найдено объявлений: {result.total}
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {result.items.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>

              {result.pages > 1 && (
                <nav
                  className="mt-10 flex items-center justify-center gap-3"
                  aria-label="Пагинация"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={result.page <= 1}
                    onClick={() => patchParams({ page: String(result.page - 1) })}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Назад
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {result.page} / {result.pages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={result.page >= result.pages}
                    onClick={() => patchParams({ page: String(result.page + 1) })}
                  >
                    Вперёд
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </nav>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-16 text-center">
              <p className="font-display text-xl">Ничего не нашлось</p>
              <p className="max-w-md text-sm text-muted-foreground">
                Попробуйте изменить запрос или сбросить фильтры — или разместите
                первое объявление сами.
              </p>
              <Button variant="secondary" onClick={resetFilters}>
                Сбросить фильтры
              </Button>
            </div>
          )}
        </section>
      </div>

      {/* Момент: стейтмент загорается слово за словом */}
      <section className="wrap-page py-20 sm:py-28" aria-label="О площадке">
        <WordHighlight text="BuyNet собирает объявления от людей рядом с вами: сравнивайте цены, задавайте вопросы в чате и договаривайтесь о встрече напрямую — без посредников и комиссий." />
      </section>

      {/* Момент: шаги с прилипающей панелью */}
      <PinnedChapters />

      {/* Close: крупный призыв */}
      <section className="wrap-page pb-24 pt-8 sm:pt-12" aria-labelledby="close-h">
        <h2 id="close-h" className="font-display max-w-2xl text-3xl leading-tight sm:text-5xl">
          Продайте первое, что лежит без дела
        </h2>
        <hr className="mt-8 border-border" />
        <div className="mt-8">
          <Button size="lg" asChild className="group/cta h-14 rounded-full px-8 text-base">
            <Link to="/create">
              Разместить объявление
              <svg
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover/cta:translate-x-[3px]"
                viewBox="0 0 12 12"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M1 6h8" />
                <path d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </Link>
          </Button>
          <p className="mt-3 text-sm text-muted-foreground">
            Бесплатно, фото до восьми штук, публикация сразу после заполнения.
          </p>
        </div>
      </section>
    </div>
  );
}
