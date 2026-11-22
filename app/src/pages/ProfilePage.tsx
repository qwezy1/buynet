import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  changePassword,
  clearAuth,
  deleteAccount,
  getMe,
  updateProfile,
  updateStoredUser,
} from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useAuth } from '@/hooks/use-auth';
import type { User } from '@/types';

export default function ProfilePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [me, setMe] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/auth', { replace: true });
      return;
    }
    getMe()
      .then((user) => {
        setMe(user);
        setName(user.name);
        setPhone(user.phone ?? '');
      })
      .catch((err) => toast.error(err.message ?? 'Не удалось загрузить профиль'));
  }, [isAuthenticated, navigate]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await updateProfile({ name: name.trim(), phone: phone.trim() });
      setMe(updated);
      updateStoredUser(updated);
      toast.success('Профиль обновлён');
    } catch (err: any) {
      toast.error(err.message ?? 'Не удалось сохранить');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Пароль изменён');
    } catch (err: any) {
      toast.error(err.message ?? 'Не удалось сменить пароль');
    } finally {
      setSavingPassword(false);
    }
  };

  const onDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount(deletePassword);
      clearAuth();
      toast.success('Аккаунт удалён');
      navigate('/');
    } catch (err: any) {
      toast.error(err.message ?? 'Не удалось удалить аккаунт');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Профиль</h1>
      {me && (
        <p className="mt-1 text-sm text-muted-foreground">
          {me.email} · на BuyNet с {formatDate(me.createdAt ?? '')}
          {me.role === 'admin' && ' · администратор'}
        </p>
      )}

      <form onSubmit={saveProfile} className="mt-6 flex flex-col gap-4 rounded-2xl border bg-card p-6">
        <h2 className="font-semibold">Личные данные</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="profile-name">Имя</Label>
          <Input
            id="profile-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={60}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="profile-phone">Телефон</Label>
          <Input
            id="profile-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+7 900 123-45-67"
            maxLength={20}
          />
          <p className="text-xs text-muted-foreground">
            Показывается покупателям по кнопке «Показать телефон».
          </p>
        </div>
        <Button type="submit" disabled={savingProfile} className="self-start">
          {savingProfile ? 'Сохраняю…' : 'Сохранить'}
        </Button>
      </form>

      <form onSubmit={savePassword} className="mt-4 flex flex-col gap-4 rounded-2xl border bg-card p-6">
        <h2 className="font-semibold">Смена пароля</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pwd-current">Текущий пароль</Label>
          <Input
            id="pwd-current"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pwd-new">Новый пароль</Label>
          <Input
            id="pwd-new"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </div>
        <Button type="submit" variant="secondary" disabled={savingPassword} className="self-start">
          {savingPassword ? 'Сохраняю…' : 'Сменить пароль'}
        </Button>
      </form>

      <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-destructive/40 bg-card p-6">
        <h2 className="font-semibold text-destructive">Опасная зона</h2>
        <p className="text-sm text-muted-foreground">
          Удаление аккаунта необратимо: вместе с ним удалятся все ваши объявления,
          избранное и переписка.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="self-start">
              Удалить аккаунт
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Удалить аккаунт?</AlertDialogTitle>
              <AlertDialogDescription>
                Это действие нельзя отменить. Введите пароль для подтверждения.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Ваш пароль"
              aria-label="Пароль для подтверждения удаления"
            />
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction
                disabled={!deletePassword || deleting}
                onClick={(e) => {
                  e.preventDefault();
                  onDeleteAccount();
                }}
              >
                {deleting ? 'Удаляю…' : 'Удалить навсегда'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
