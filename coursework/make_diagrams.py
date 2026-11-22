# -*- coding: utf-8 -*-
"""Генерация схем для курсовой работы по проекту BuyNet."""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Ellipse
import os

plt.rcParams["font.family"] = "DejaVu Serif"
plt.rcParams["font.size"] = 10

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(OUT, exist_ok=True)

BORDER = "#222222"
FILL = "#FFFFFF"
GROUP = "#F3F3F3"
ACCENT = "#E4EFE9"


def box(ax, x, y, w, h, text, fc=FILL, fs=10, bold=False, lw=1.2, rounded=0.02):
    p = FancyBboxPatch((x, y), w, h,
                       boxstyle=f"round,pad=0.008,rounding_size={rounded}",
                       fc=fc, ec=BORDER, lw=lw, zorder=2)
    ax.add_patch(p)
    ax.text(x + w / 2, y + h / 2, text, ha="center", va="center",
            fontsize=fs, color="#111111", zorder=3,
            fontweight="bold" if bold else "normal", linespacing=1.35)


def arrow(ax, x1, y1, x2, y2, text="", fs=9, style="-|>", lw=1.1, dashed=False,
          text_dx=0.0, text_dy=0.06):
    ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                arrowprops=dict(arrowstyle=style, color=BORDER, lw=lw,
                                linestyle="--" if dashed else "-",
                                shrinkA=2, shrinkB=2), zorder=1)
    if text:
        ax.text((x1 + x2) / 2 + text_dx, (y1 + y2) / 2 + text_dy, text,
                ha="center", va="bottom", fontsize=fs, color="#111111", zorder=3)


# ---------------------------------------------------------------- 1. АРХИТЕКТУРА
fig, ax = plt.subplots(figsize=(9.2, 5.6), dpi=200)
ax.set_xlim(0, 10); ax.set_ylim(0, 6.2); ax.axis("off")

box(ax, 3.6, 5.1, 2.8, 0.85, "Браузер пользователя\n(React SPA)", fc=ACCENT, bold=True)
box(ax, 3.4, 3.35, 3.2, 1.05,
    "nginx :80\nраздача SPA, прокси /api и /uploads", fc=GROUP)
box(ax, 3.4, 1.55, 3.2, 1.15,
    "Серверное приложение\nNestJS REST API :3000\nJWT, RBAC, CRUD, поиск, чат", bold=True)
box(ax, 0.45, 0.1, 3.4, 0.95, "PostgreSQL 16\n(локально: sql.js)", fc=GROUP)
box(ax, 6.15, 0.1, 3.4, 0.95, "Файловое хранилище\nuploads/ (фотографии)", fc=GROUP)

arrow(ax, 5.0, 5.1, 5.0, 4.4, "HTTP/HTTPS, JSON", fs=8.5)
arrow(ax, 5.0, 3.35, 5.0, 2.7, "REST-запросы /api/*", fs=8.5)
arrow(ax, 3.4, 2.1, 3.85, 1.05, "TypeORM", fs=8.5)
arrow(ax, 6.6, 1.55, 7.8, 1.05, "Multer, файлы", fs=8.5)

fig.tight_layout()
fig.savefig(os.path.join(OUT, "d1-arch.png"), bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 2. USE CASE
fig, ax = plt.subplots(figsize=(9.6, 6.4), dpi=200)
ax.set_xlim(0, 13); ax.set_ylim(0, 9); ax.axis("off")

# рамка системы
ax.add_patch(FancyBboxPatch((3.1, 0.3), 6.6, 8.2, boxstyle="round,pad=0.01,rounding_size=0.03",
                            fc="white", ec=BORDER, lw=1.2, zorder=1))
ax.text(6.4, 8.0, "Система BuyNet", ha="center", fontsize=11, fontweight="bold")

def actor(ax, x, y, name):
    ax.add_patch(plt.Circle((x, y + 0.55), 0.22, fc="white", ec=BORDER, lw=1.4, zorder=3))
    ax.plot([x, x], [y + 0.33, y - 0.25], color=BORDER, lw=1.4, zorder=3)
    ax.plot([x - 0.3, x + 0.3], [y + 0.15, y + 0.15], color=BORDER, lw=1.4, zorder=3)
    ax.plot([x, x - 0.28], [y - 0.25, y - 0.7], color=BORDER, lw=1.4, zorder=3)
    ax.plot([x, x + 0.28], [y - 0.25, y - 0.7], color=BORDER, lw=1.4, zorder=3)
    ax.text(x, y - 1.05, name, ha="center", fontsize=10, fontweight="bold")

def uc(ax, x, y, text, w=2.1, h=0.78, fs=8.6):
    ax.add_patch(Ellipse((x, y), w, h, fc=GROUP, ec=BORDER, lw=1.0, zorder=2))
    ax.text(x, y, text, ha="center", va="center", fontsize=fs, zorder=3, linespacing=1.25)

def link(ax, x1, y1, x2, y2):
    ax.plot([x1, x2], [y1, y2], color=BORDER, lw=0.9, zorder=1)

actor(ax, 1.3, 6.4, "Гость")
actor(ax, 1.3, 3.0, "Пользователь")
actor(ax, 11.4, 4.7, "Администратор")

# гость
uc(ax, 4.6, 7.2, "Просмотр каталога,\nпоиск и фильтры")
uc(ax, 4.6, 6.1, "Просмотр карточки\nобъявления")
uc(ax, 4.6, 5.0, "Регистрация\nи вход")
link(ax, 1.6, 6.6, 3.6, 7.2)
link(ax, 1.6, 6.5, 3.6, 6.1)
link(ax, 1.6, 6.4, 3.6, 5.0)

# пользователь
uc(ax, 7.9, 7.2, "Публикация и правка\nобъявлений, фото")
uc(ax, 7.9, 6.1, "Избранное")
uc(ax, 7.9, 5.0, "Чат с продавцом")
uc(ax, 7.9, 3.9, "Управление\nпрофилем")
link(ax, 1.6, 3.3, 6.85, 7.2)
link(ax, 1.6, 3.15, 6.85, 6.1)
link(ax, 1.6, 3.0, 6.85, 5.0)
link(ax, 1.6, 2.85, 6.85, 3.9)

# администратор
uc(ax, 7.9, 2.3, "Модерация\nобъявлений")
uc(ax, 7.9, 1.2, "Управление\nпользователями")
uc(ax, 4.6, 1.7, "Просмотр статистики\nплощадки")
link(ax, 11.1, 4.5, 8.95, 2.3)
link(ax, 11.1, 4.4, 8.95, 1.2)
link(ax, 11.1, 4.6, 5.7, 1.75)

fig.tight_layout()
fig.savefig(os.path.join(OUT, "d2-usecase.png"), bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 3. ER-ДИАГРАММА
fig, ax = plt.subplots(figsize=(10.2, 7.2), dpi=200)
ax.set_xlim(0, 14); ax.set_ylim(0, 10); ax.axis("off")

def entity(ax, x, y, w, name, attrs, h_row=0.34, fs=8.2):
    h = 0.5 + h_row * len(attrs)
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="square,pad=0.0",
                                fc="white", ec=BORDER, lw=1.2, zorder=2))
    ax.add_patch(FancyBboxPatch((x, y + h - 0.5), w, 0.5, boxstyle="square,pad=0.0",
                                fc=ACCENT, ec=BORDER, lw=1.2, zorder=3))
    ax.text(x + w / 2, y + h - 0.25, name, ha="center", va="center",
            fontsize=9.5, fontweight="bold", zorder=4)
    for i, a in enumerate(attrs):
        ax.text(x + 0.12, y + h - 0.5 - h_row * (i + 0.62), a, ha="left",
                va="center", fontsize=fs, zorder=4, family="DejaVu Serif")
    return (x, y, w, h)

e_user = entity(ax, 0.5, 6.1, 3.6, "User (пользователь)",
                ["PK id", "email (уникальный)", "name", "passwordHash", "phone", "role: user / admin"])
e_list = entity(ax, 5.2, 5.7, 3.8, "Listing (объявление)",
                ["PK id", "title", "description", "price", "city", "imageUrl", "isActive", "views",
                 "FK category", "FK author"])
e_cat = entity(ax, 10.2, 6.5, 3.2, "Category (категория)",
               ["PK id", "slug", "name"])
e_img = entity(ax, 10.2, 3.4, 3.2, "ListingImage (фото)",
               ["PK id", "url", "sort", "FK listing"])
e_fav = entity(ax, 0.5, 3.2, 3.6, "Favorite (избранное)",
               ["PK id", "FK user", "FK listing"])
e_dlg = entity(ax, 5.2, 2.6, 3.8, "Dialog (диалог)",
               ["PK id", "FK listing", "FK buyer", "FK seller", "messagesCount"])
e_msg = entity(ax, 0.5, 0.2, 3.6, "DialogMessage",
               ["PK id", "FK dialog", "FK sender", "text", "isRead"])

def rel(ax, p1, p2, label, lx=0.0, ly=0.12):
    ax.plot([p1[0], p2[0]], [p1[1], p2[1]], color=BORDER, lw=1.0, zorder=1)
    ax.text((p1[0]+p2[0])/2 + lx, (p1[1]+p2[1])/2 + ly, label, fontsize=8,
            ha="center", color="#111111",
            bbox=dict(fc="white", ec="none", pad=0.6))

rel(ax, (4.1, 8.0), (5.2, 8.2), "1 : N")
rel(ax, (11.8, 6.5), (9.0, 7.4), "1 : N")
rel(ax, (11.8, 3.98), (9.0, 6.2), "N : 1")
rel(ax, (4.1, 4.2), (5.2, 6.3), "N : 1")
rel(ax, (2.3, 6.1), (2.3, 4.6), "1 : N")
rel(ax, (7.1, 5.7), (7.1, 4.55), "1 : N")
rel(ax, (5.2, 3.6), (4.1, 1.6), "1 : N")

fig.tight_layout()
fig.savefig(os.path.join(OUT, "d3-er.png"), bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 4. МОДУЛЬНАЯ СТРУКТУРА
fig, ax = plt.subplots(figsize=(9.6, 5.8), dpi=200)
ax.set_xlim(0, 12); ax.set_ylim(0, 7); ax.axis("off")

box(ax, 4.35, 5.7, 3.3, 0.9, "AppModule\n(корневой модуль)", fc=ACCENT, bold=True)

mods = [
    ("AuthModule\nJWT, bcrypt", 0.5),
    ("ListingsModule\nCRUD, поиск", 3.4),
    ("CategoriesModule\nкаталог", 6.3),
    ("FavoritesModule\nизбранное", 9.2),
    ("UploadsModule\nзагрузка фото", 0.5),
    ("MessagesModule\nдиалоги, чат", 3.4),
    ("UsersModule\nпрофиль", 6.3),
    ("AdminModule\nмодерация, стат.", 9.2),
]
for i, (name, x) in enumerate(mods):
    row = 0 if i < 4 else 1
    y = 3.4 if row == 0 else 1.4
    box(ax, x, y, 2.3, 1.0, name, fc=GROUP, fs=8.6)
    arrow(ax, x + 1.15, y + 1.0, 6.0, 5.7, "", lw=0.9)

fig.tight_layout()
fig.savefig(os.path.join(OUT, "d4-modules.png"), bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 5. РАЗВЁРТЫВАНИЕ
fig, ax = plt.subplots(figsize=(9.6, 5.4), dpi=200)
ax.set_xlim(0, 12); ax.set_ylim(0, 6.6); ax.axis("off")

ax.add_patch(FancyBboxPatch((0.4, 0.4), 11.2, 5.4, boxstyle="round,pad=0.01,rounding_size=0.03",
                            fc="#FAFAFA", ec=BORDER, lw=1.3, zorder=1))
ax.text(6.0, 5.35, "Docker Compose (хост-машина)", ha="center", fontsize=11, fontweight="bold")

box(ax, 4.35, 3.6, 3.3, 1.25, "frontend\nnginx :80\nSPA + прокси /api", fc=ACCENT, bold=True)
box(ax, 0.9, 1.4, 3.3, 1.25, "backend\nNestJS :3000\nREST API", bold=True)
box(ax, 7.8, 1.4, 3.3, 1.25, "db\nPostgreSQL 16\nhealthcheck", bold=True)

box(ax, 8.6, 3.6, 2.6, 0.8, "volume db-data", fc=GROUP, fs=9)
box(ax, 1.6, 3.6, 2.6, 0.8, "volume uploads-data", fc=GROUP, fs=9)

arrow(ax, 6.0, 3.6, 2.55, 2.65, "HTTP :3000", fs=8.5)
arrow(ax, 4.2, 2.0, 7.8, 2.0, "TCP :5432", fs=8.5)
arrow(ax, 2.9, 3.6, 2.55, 2.65, "", lw=0.9, dashed=True)
arrow(ax, 9.9, 3.6, 9.45, 2.65, "", lw=0.9, dashed=True)

ax.text(6.0, 6.05, "Порты хоста: 8090 (сайт), 3000 (API), 5432 (СУБД)", ha="center", fontsize=8.6)

fig.tight_layout()
fig.savefig(os.path.join(OUT, "d5-deploy.png"), bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 6. ПОСЛЕДОВАТЕЛЬНОСТЬ АУТЕНТИФИКАЦИИ
fig, ax = plt.subplots(figsize=(9.6, 5.8), dpi=200)
ax.set_xlim(0, 12); ax.set_ylim(0, 7); ax.axis("off")

actors = [("Клиент (SPA)", 1.8), ("AuthController", 5.2), ("AuthService", 8.0), ("СУБД", 10.8)]
for name, x in actors:
    box(ax, x - 1.05, 6.0, 2.1, 0.7, name, fc=ACCENT if x == 1.8 else GROUP, fs=9, bold=(x==1.8))
    ax.plot([x, x], [0.5, 6.0], color=BORDER, lw=0.9, linestyle="--", zorder=1)

def msg(ax, x1, x2, y, text, ret=False):
    ax.annotate("", xy=(x2, y), xytext=(x1, y),
                arrowprops=dict(arrowstyle="-|>", color=BORDER, lw=1.1,
                                linestyle="--" if ret else "-", shrinkA=2, shrinkB=2))
    ax.text((x1 + x2) / 2, y + 0.14, text, ha="center", fontsize=8.2)

msg(ax, 1.8, 5.2, 5.4, "POST /api/auth/login (email, пароль)")
msg(ax, 5.2, 8.0, 4.7, "login(dto)")
msg(ax, 8.0, 10.8, 4.0, "findOne(email)")
msg(ax, 10.8, 8.0, 3.4, "User", ret=True)
ax.text(9.4, 2.75, "bcrypt.compare(пароль, hash)", fontsize=8.2, ha="center")
msg(ax, 8.0, 5.2, 2.1, "JWT (sub, email) + профиль", ret=True)
msg(ax, 5.2, 1.8, 1.4, "200 OK: { token, user }", ret=True)
ax.text(1.8, 0.85, "токен сохраняется и передаётся\nв заголовке Authorization: Bearer", fontsize=8.2, ha="center")

fig.tight_layout()
fig.savefig(os.path.join(OUT, "d6-auth.png"), bbox_inches="tight", facecolor="white")
plt.close(fig)

print("OK:", sorted(f for f in os.listdir(OUT) if f.startswith("d")))
