import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Calendar, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ListingCard } from '@/components/ListingCard';
import { getSellerProfile } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { SellerProfile } from '@/types';

export default function SellerPage() {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<SellerProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getSellerProfile(Number(id))
      .then(setProfile)
      .catch((err) => setError(err.message ?? 'Не удалось загрузить продавца'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link to="/">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          На главную
        </Link>
      </Button>

      {loading ? (
        <>
          <Skeleton className="h-24 w-full rounded-2xl" />
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/3] w-full rounded-2xl" />
            ))}
          </div>
        </>
      ) : error || !profile ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-16 text-center">
          <p className="font-semibold">{error ?? 'Продавец не найден'}</p>
          <Button variant="secondary" asChild>
            <Link to="/">На главную</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4 rounded-2xl border bg-card p-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <UserIcon className="h-7 w-7 text-primary" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold">{profile.user.name}</h1>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                На BuyNet с {formatDate(profile.user.createdAt)} · объявлений:{' '}
                {profile.user.listingsCount}
              </p>
            </div>
          </div>

          <h2 className="font-display mb-4 mt-8 text-xl font-semibold">
            Объявления продавца
          </h2>
          {profile.listings.length === 0 ? (
            <p className="rounded-2xl border bg-card py-12 text-center text-muted-foreground">
              Сейчас нет активных объявлений.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {profile.listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
