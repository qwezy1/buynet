import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  ArrowLeft,
  Calendar,
  Eye,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ListingCard } from '@/components/ListingCard';
import {
  getListing,
  getListingContact,
  getSimilarListings,
  openDialog,
} from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { recordView } from '@/hooks/use-recent';
import { useAuth } from '@/hooks/use-auth';
import type { Listing, SellerContact } from '@/types';

function Gallery({ images, title }: { images: string[]; title: string }) {
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return (
      <div
        className="flex aspect-[4/3] items-center justify-center rounded-2xl border bg-muted font-display text-8xl font-semibold text-primary/25"
        aria-hidden="true"
      >
        {title.charAt(0)}
      </div>
    );
  }

  const current = Math.min(active, images.length - 1);
  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-2xl border bg-muted">
        <img
          src={images[current]}
          alt={title}
          className="aspect-[4/3] w-full object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Фотографии">
          {images.map((url, i) => (
            <button
              key={url}
              type="button"
              role="tab"
              aria-selected={i === current}
              aria-label={`Фото ${i + 1}`}
              onClick={() => setActive(i)}
              className={`h-16 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                i === current ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [similar, setSimilar] = useState<Listing[]>([]);
  const [contact, setContact] = useState<SellerContact | null>(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setSimilar([]);
    setContact(null);
    getListing(Number(id))
      .then((l) => {
        setListing(l);
        recordView(l.id);
        getSimilarListings(l.id)
          .then(setSimilar)
          .catch(() => setSimilar([]));
      })
      .catch((err) => setError(err.message ?? 'Не удалось загрузить объявление'))
      .finally(() => setLoading(false));
  }, [id]);

  const showPhone = async () => {
    if (!listing) return;
    setContactLoading(true);
    try {
      setContact(await getListingContact(listing.id));
    } catch (err: any) {
      toast.error(err.message ?? 'Не удалось загрузить контакты');
    } finally {
      setContactLoading(false);
    }
  };

  const writeSeller = async () => {
    if (!listing) return;
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    setChatLoading(true);
    try {
      const dialog = await openDialog(listing.id);
      navigate(`/dialogs/${dialog.id}`);
    } catch (err: any) {
      toast.error(err.message ?? 'Не удалось открыть диалог');
    } finally {
      setChatLoading(false);
    }
  };

  const isOwn = !!user && !!listing?.author && user.id === listing.author.id;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link to="/">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Ко всем объявлениям
        </Link>
      </Button>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      ) : error || !listing ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-16 text-center">
          <p className="font-semibold">{error ?? 'Объявление не найдено'}</p>
          <Button variant="secondary" asChild>
            <Link to="/">На главную</Link>
          </Button>
        </div>
      ) : (
        <article className="grid gap-6 md:grid-cols-2">
          <Gallery images={listing.images ?? []} title={listing.title} />

          <div className="flex flex-col gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2">
                {listing.category && (
                  <Badge variant="secondary">{listing.category.name}</Badge>
                )}
                {!listing.isActive && (
                  <Badge variant="destructive">Снято с публикации</Badge>
                )}
              </div>
              <h1 className="font-display text-2xl font-semibold leading-tight">
                {listing.title}
              </h1>
            </div>
            <div className="price-text text-3xl text-primary">
              {formatPrice(listing.price)}
            </div>

            <dl className="flex flex-col gap-2 rounded-2xl border bg-card p-4 text-sm">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <dt className="sr-only">Город</dt>
                <dd>{listing.city}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <dt className="sr-only">Дата публикации</dt>
                <dd>{formatDate(listing.createdAt)}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <dt className="sr-only">Просмотры</dt>
                <dd>{listing.views} просмотров</dd>
              </div>
              {(listing.favoritesCount ?? 0) > 0 && (
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <dt className="sr-only">В избранном</dt>
                  <dd>В избранном у {listing.favoritesCount} чел.</dd>
                </div>
              )}
            </dl>

            {listing.author && (
              <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
                <Link
                  to={`/seller/${listing.author.id}`}
                  className="flex items-center gap-2 font-semibold hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                >
                  <UserIcon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  {listing.author.name}
                </Link>
                {contact?.phone && (
                  <a
                    href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                    className="text-lg font-semibold text-primary"
                  >
                    {contact.phone}
                  </a>
                )}
                <div className="flex flex-wrap gap-2">
                  {!contact && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={showPhone}
                      disabled={contactLoading}
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      {contactLoading ? 'Загрузка…' : 'Показать телефон'}
                    </Button>
                  )}
                  {contact && !contact.phone && (
                    <p className="text-sm text-muted-foreground">
                      Продавец не указал телефон — напишите ему в чат.
                    </p>
                  )}
                  {!isOwn && (
                    <Button size="sm" onClick={writeSeller} disabled={chatLoading}>
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      {chatLoading ? 'Открываю…' : 'Написать продавцу'}
                    </Button>
                  )}
                  {isOwn && (
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/edit/${listing.id}`}>Редактировать</Link>
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div>
              <h2 className="mb-1 font-semibold">Описание</h2>
              <p className="whitespace-pre-wrap text-muted-foreground">
                {listing.description}
              </p>
            </div>
          </div>
        </article>
      )}

      {!loading && similar.length > 0 && (
        <section className="mt-10" aria-label="Похожие объявления">
          <h2 className="font-display mb-4 text-xl font-semibold">
            Похожие объявления
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
