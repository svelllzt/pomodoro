# 🍅 Pomodoro Focus

Полноценный Pomodoro-таймер с задачами, статистикой, радио для фокуса и игровыми power-up.  
Бэкенд на **Python (FastAPI)**, фронтенд на чистом **HTML / CSS / JavaScript** — без React, Vue и CDN.

![Python](https://img.shields.io/badge/Python-3.10+-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

---

## Содержание

- [Что это](#что-это)
- [Что сделано](#что-сделано)
- [Как сделано](#как-сделано)
- [Через что и какое ПО](#через-что-и-какое-по)
- [Три мысли о проекте](#три-мысли-о-проекте)
- [Быстрый старт](#быстрый-старт)
- [Структура проекта](#структура-проекта)
- [API](#api)
- [Как залить на GitHub (для новичка)](#как-залить-на-github-для-новичка)

---

## Что это

Веб-приложение по методу Pomodoro: 25 минут работы → короткий перерыв → после нескольких циклов длинный перерыв.  
Всё работает в браузере, данные задач и статистики хранятся в памяти сервера (после перезапуска сбрасываются).

---

## Что сделано

### Таймер
- Режимы: **Pomodoro**, **Short Break**, **Long Break** (вкладки над кругом)
- SVG-кольцо прогресса, цвет меняется по режиму
- Настраиваемые длительности, auto-start перерывов и помидоров
- Горячие клавиши: `Пробел` — старт/пауза, `R` — сброс, `N` — новая задача
- Заголовок вкладки с обратным отсчётом, favicon 🍅

### Задачи
- Создание, активация, удаление
- Эмодзи-настроение (🧠💻🎨📖💪🧘)
- Прогресс-бар: выполнено / запланировано помидоров

### Статистика
- Помидоры за сегодня, минуты фокуса, топ-задача
- Мини-график за 5 дней
- **Daily Flame** — огонёк по активности + серия дней (streak)

### Музыка для фокуса (Icecast)
- Потоки через HTML `<audio>` (без синтеза звука в браузере)
- Станции: Lofi Hip Hop, Chillhop, Smooth Ambient, Ambient Chillout
- Связка с таймером: play на работе, pause на паузе, тише на перерыве

### UI / UX
- Тёмная тема, glassmorphism
- **Ambient Mode** — фон-градиент, «дыхание» таймера
- Частицы при завершении помидора
- Мотивирующие цитаты в простое
- Выезжающие панели: настройки, статистика

### Power-up система
- Каждые 2 помидора — случайный бонус (6 типов)
- Инвентарь 🎒, карточка награды с анимацией
- API: `GET /api/powerups`, `POST /api/powerups/generate`, `POST /api/powerups/{id}/use`

---

## Как сделано

| Слой | Технологии |
|------|------------|
| **Сервер** | Python 3, FastAPI, Uvicorn, Pydantic |
| **Данные** | In-memory словарь в `app/store.py` |
| **Фронт** | HTML5, CSS3 (переменные, анимации, flex), vanilla JS |
| **Музыка** | `MusicController` + тег `<audio>` + Icecast URL |
| **Эффекты** | Canvas-free: SVG, CSS, `requestAnimationFrame` для частиц |

### Архитектура бэкенда

```
main.py → app/server.py
           ├── routers/pages.py    → отдача index.html
           ├── routers/tasks.py    → CRUD задач
           ├── routers/stats.py    → статистика + завершение помидора
           ├── routers/settings.py → настройки таймера
           └── routers/powerups.py → power-ups
```

### Архитектура фронтенда

```
index.html
├── css/style.css
└── js/
    ├── app.js           — таймер, задачи, UI, API
    ├── audio-engine.js  — MusicController (радио)
    ├── particles.js     — взрыв частиц
    └── powerups.js      — инвентарь и карточки наград
```

Логика таймера: состояние в `app.js` → `fetch` к REST API → обновление DOM.  
Никаких фреймворков — модули подключены скриптами в `index.html`.

---

## Через что и какое ПО

| Задача | Инструмент |
|--------|------------|
| Редактор кода | **Cursor** (или VS Code) |
| Язык сервера | **Python 3.10+** |
| Запуск API | **Uvicorn** |
| Браузер для проверки | Chrome / Firefox |
| Терминал | bash (Linux) |
| Git + хостинг кода | **Git**, **GitHub** |
| ИИ-помощник при разработке | Cursor Agent (описание ТЗ → код по файлам) |

Установка зависимостей:

```bash
pip install -r requirements.txt
# или локально в папку vendor:
pip install --target ./vendor -r requirements.txt
```

---

## Три мысли о проекте

1. **Простой стек — сильная сторона.** FastAPI + чистый JS дают понятную структуру: новичок видит, где API, где UI, где стили. Не нужно знать сборщик и npm, чтобы запустить проект.

2. **Фичи важнее «красивого кода».** Power-ups, радио, ambient и streak превращают обычный таймер в запоминающийся продукт — это учит думать о UX, а не только о кнопке «старт».

3. **In-memory — осознанный компромисс.** Для портфолио и демо этого достаточно; следующий шаг — SQLite или PostgreSQL, если нужно сохранять историю между перезапусками.

---

## Быстрый старт

### 1. Клонировать репозиторий

```bash
git clone https://github.com/ВАШ_ЛОГИН/pomodoro-app.git
cd pomodoro-app
```

### 2. Установить зависимости

```bash
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Если `venv` недоступен:

```bash
pip install --target ./vendor -r requirements.txt
export PYTHONPATH=./vendor
```

### 3. Запустить

```bash
python main.py
```

Открыть в браузере: **http://localhost:8000**

---

## Структура проекта

```
pomodoro-app/
├── main.py                 # точка входа
├── requirements.txt
├── README.md
├── app/
│   ├── server.py
│   ├── models.py
│   ├── store.py
│   ├── routers/
│   │   ├── pages.py
│   │   ├── tasks.py
│   │   ├── stats.py
│   │   ├── settings.py
│   │   └── powerups.py
│   └── static/
│       ├── index.html
│       ├── css/style.css
│       └── js/
│           ├── app.js
│           ├── audio-engine.js
│           ├── particles.js
│           └── powerups.js
```

---

## API

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/` | Главная страница |
| GET/POST/PATCH/DELETE | `/api/tasks` | Задачи |
| GET | `/api/stats` | Статистика |
| POST | `/api/pomodoro/complete` | Завершить помидор |
| GET/PATCH | `/api/settings` | Настройки таймера |
| GET | `/api/powerups` | Активные power-ups |
| POST | `/api/powerups/generate` | Сгенерировать power-up |
| POST | `/api/powerups/{id}/use` | Использовать power-up |

---

## Как залить на GitHub (для новичка)

Пошагово, с нуля. Нужны: аккаунт на [github.com](https://github.com) и Git в системе.

### Шаг 0. Проверить Git

```bash
git --version
```

Если команды нет — установи: `sudo apt install git` (Linux) или [git-scm.com](https://git-scm.com/) (Windows/Mac).

### Шаг 1. Настроить имя (один раз)

```bash
git config --global user.name "Ваше Имя"
git config --global user.email "ваш@email.com"
```

### Шаг 2. Создать репозиторий на GitHub

1. Зайти на GitHub → кнопка **New repository**
2. Имя, например: `pomodoro-app`
3. **Public** или Private — на выбор
4. **Не** ставить галочки «Add README» / «Add .gitignore» (у нас уже есть файлы)
5. Нажать **Create repository**

Скопировать URL вида: `https://github.com/USERNAME/pomodoro-app.git`

### Шаг 3. Открыть терминал в папке проекта

```bash
cd "/путь/к/pomodoro-app"
```

### Шаг 4. Инициализировать Git и первый коммит

```bash
git init
git add .
git status
git commit -m "Первый коммит: Pomodoro Focus — таймер, задачи, радио, power-ups"
```

`git add .` добавляет все файлы, кроме тех, что в `.gitignore` (папки `vendor/`, `.venv/` не попадут в репозиторий — это правильно).

### Шаг 5. Привязать GitHub и отправить код

```bash
git branch -M main
git remote add origin https://github.com/USERNAME/pomodoro-app.git
git push -u origin main
```

GitHub попросит логин. Варианты входа:
- **Personal Access Token** (Settings → Developer settings → Tokens) вместо пароля
- или **GitHub CLI**: `gh auth login`

После `push` обнови страницу репозитория — файлы появятся на GitHub.

### Шаг 6. Обновлять проект после изменений

```bash
git add .
git commit -m "Кратко: что изменил"
git push
```

### Частые ошибки

| Проблема | Решение |
|---------|---------|
| `remote origin already exists` | `git remote set-url origin https://github.com/...` |
| `failed to push` | Проверить токен / права на репозиторий |
| Залились гигабайты | Проверить `.gitignore`, не коммитить `vendor/` и `.venv/` |
| README не отображается | Файл должен называться `README.md` в корне репозитория |

### Красиво оформить репозиторий на GitHub

1. В настройках репозитория → **About** → добавить описание и теги: `pomodoro`, `fastapi`, `javascript`, `productivity`
2. В **Settings → Pages** можно включить GitHub Pages (нужен отдельный деплой бэкенда; для демо чаще запускают локально или на VPS)

---

## Лицензия

MIT — используй свободно, указывай автора при желании.

---

## Автор

Сделано как учебный / портфолио-проект с помощью Cursor AI и ручной доработки.

Если нашёл баг — открой **Issue** на GitHub или пришли pull request.
# pomodoro
