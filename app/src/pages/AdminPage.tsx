import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  adminDeleteListing,
  adminSetListingActive,
  adminSetUserRole,
  getAdminListings,
  getAdminStats,
  getAdminUsers,
} from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { useAuth } from '@/hooks/use-auth';
import type { AdminStats, AdminUser, SearchResult } from '@/types';

function StatsCards({ stats }: { stats: AdminStats }) {
  const cards = [
    { label: 'Пользователей', value: stats.users },
    { label: 'Объявлений всего', value: stats.listings },
    { label: 'Активных объявлений', value: stats.activeListings },
    { label: 'Добавлений в избранное', value: stats.favorites },
    { label: 'Диалогов', value: stats.dialogs },
    { label: 'Сообщений', value: stats.messages },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map((c) => (
        <div key={c.label} className="rounded-2xl border bg-card p-4">
          <p className="font-display text-2xl font-semibold text-primary">{c.value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{c.label}</p>
        </div>
      ))}
    </div>
  );
}

function CategoryBars({ stats }: { stats: AdminStats }) {
  const max = Math.max(1, ...stats.byCategory.map((c) => c.count));
  return (
    <div className="rounded-2xl border bg-card p-5">
      <h2 className="mb-4 font-semibold">Объявления по категориям</h2>
      <div className="flex flex-col gap-2.5">
        {stats.byCategory.map((c) => (
          <div key={c.name} className="flex items-center gap-3 text-sm">
            <span className="w-32 shrink-0 truncate">{c.name}</span>
            <div className="h-4 flex-1 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${(c.count / max) * 100}%` }}
              />
            </div>
            <span className="w-8 text-right font-medium">{c.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Pager({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (p: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-4 flex items-center justify-center gap-3" aria-label="Пагинация">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Назад
      </Button>
      <span className="text-sm text-muted-foreground">
        {page} / {pages}
      </span>
      <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Вперёд
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </nav>
  );
}

export default function AdminPage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<AdminStats | null>(null);

  const [listingsQ, setListingsQ] = useState('');
  const [listingsPage, setListingsPage] = useState(1);
  const [listings, setListings] = useState<SearchResult | null>(null);

  const [usersQ, setUsersQ] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [users, setUsers] = useState<{ items: AdminUser[]; total: number; page: number; pages: number } | null>(null);

  const isAdmin = isAuthenticated && user?.role === 'admin';

  useEffect(() => {
    if (isAuthenticated && !isAdmin) navigate('/', { replace: true });
  }, [isAuthenticated, isAdmin, navigate]);

  const loadStats = useCallback(() => {
    getAdminStats().then(setStats).catch((err) => toast.error(err.message));
  }, []);

  const loadListings = useCallback(() => {
    getAdminListings(listingsQ, listingsPage)
      .then(setListings)
      .catch((err) => toast.error(err.message));
  }, [listingsQ, listingsPage]);

  const loadUsers = useCallback(() => {
    getAdminUsers(usersQ, usersPage)
      .then(setUsers)
      .catch((err) => toast.error(err.message));
  }, [usersQ, usersPage]);

  useEffect(() => {
    if (!isAdmin) return;
    loadStats();
  }, [isAdmin, loadStats]);

  useEffect(() => {
    if (isAdmin) loadListings();
  }, [isAdmin, loadListings]);

  useEffect(() => {
    if (isAdmin) loadUsers();
  }, [isAdmin, loadUsers]);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-muted-foreground">
        Проверяю права доступа…
      </div>
    );
  }

  const toggleListing = async (id: number, isActive: boolean) => {
    try {
      await adminSetListingActive(id, isActive);
      toast.success(isActive ? 'Объявление активировано' : 'Объявление снято с публикации');
      loadListings();
      loadStats();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const removeListing = async (id: number) => {
    try {
      await adminDeleteListing(id);
      toast.success('Объявление удалено');
      loadListings();
      loadStats();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const toggleRole = async (u: AdminUser) => {
    const role = u.role === 'admin' ? 'user' : 'admin';
    try {
      await adminSetUserRole(u.id, role);
      toast.success(
        role === 'admin'
          ? `${u.name} теперь администратор`
          : `${u.name} больше не администратор`,
      );
      loadUsers();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Панель администратора</h1>

      <div className="mt-6">
        {stats ? <StatsCards stats={stats} /> : <Skeleton className="h-24 w-full rounded-2xl" />}
      </div>

      <div className="mt-4">{stats && <CategoryBars stats={stats} />}</div>

      <Tabs defaultValue="listings" className="mt-8">
        <TabsList>
          <TabsTrigger value="listings">Объявления</TabsTrigger>
          <TabsTrigger value="users">Пользователи</TabsTrigger>
        </TabsList>

        <TabsContent value="listings">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setListingsPage(1);
              loadListings();
            }}
            className="mb-4 flex max-w-md gap-2"
            role="search"
          >
            <Input
              value={listingsQ}
              onChange={(e) => setListingsQ(e.target.value)}
              placeholder="Поиск по заголовку…"
              aria-label="Поиск объявлений"
            />
            <Button type="submit" variant="secondary">
              <Search className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          {!listings ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : (
            <>
              <div className="overflow-x-auto rounded-2xl border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Объявление</TableHead>
                      <TableHead>Автор</TableHead>
                      <TableHead>Цена</TableHead>
                      <TableHead>Дата</TableHead>
                      <TableHead>Активно</TableHead>
                      <TableHead className="text-right">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {listings.items.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="max-w-60">
                          <Link to={`/listing/${l.id}`} className="line-clamp-1 font-medium hover:text-primary">
                            {l.title}
                          </Link>
                          {!l.isActive && (
                            <Badge variant="secondary" className="ml-2">снято</Badge>
                          )}
                        </TableCell>
                        <TableCell>{l.author?.name}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatPrice(l.price)}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(l.createdAt)}</TableCell>
                        <TableCell>
                          <Switch
                            checked={l.isActive}
                            onCheckedChange={(v) => toggleListing(l.id, v)}
                            aria-label={`Активность «${l.title}»`}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" aria-label={`Удалить «${l.title}»`}>
                                <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Удалить объявление?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  «{l.title}» будет удалено безвозвратно вместе с фото и перепиской.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Отмена</AlertDialogCancel>
                                <AlertDialogAction onClick={() => removeListing(l.id)}>
                                  Удалить
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pager page={listings.page} pages={listings.pages} onPage={setListingsPage} />
            </>
          )}
        </TabsContent>

        <TabsContent value="users">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setUsersPage(1);
              loadUsers();
            }}
            className="mb-4 flex max-w-md gap-2"
            role="search"
          >
            <Input
              value={usersQ}
              onChange={(e) => setUsersQ(e.target.value)}
              placeholder="Поиск по имени или email…"
              aria-label="Поиск пользователей"
            />
            <Button type="submit" variant="secondary">
              <Search className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          {!users ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : (
            <>
              <div className="overflow-x-auto rounded-2xl border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Пользователь</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Объявлений</TableHead>
                      <TableHead>Регистрация</TableHead>
                      <TableHead>Роль</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.items.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.name}</TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>{u.listingsCount}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(u.createdAt)}</TableCell>
                        <TableCell>
                          {u.id === user?.id ? (
                            <Badge>это вы</Badge>
                          ) : (
                            <Button variant="outline" size="sm" onClick={() => toggleRole(u)}>
                              {u.role === 'admin' ? 'Снять админа' : 'Сделать админом'}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pager page={users.page} pages={users.pages} onPage={setUsersPage} />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
