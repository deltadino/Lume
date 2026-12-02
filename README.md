# LUME — складской учёт мебели

Учебный проект ПМ 4: HTML/CSS/JavaScript + Node.js/Express + PostgreSQL/Prisma.

## Возможности
- Роли ADMIN и EMPLOYEE, JWT-авторизация.
- Каталог, поиск, фильтр категорий, остатки и индикатор минимального запаса.
- Приход, расход и корректировка остатков с журналом операций.
- Управление товарами доступно администратору.
- Загрузка JPG/PNG/WEBP до 3 МБ.
- API health-check, Helmet, CORS, rate limit, Jest/Supertest.

## Запуск
1. Установить Node.js LTS и PostgreSQL.
2. Создать БД `lume_db`.
3. Скопировать `.env.example` в `.env` и указать DATABASE_URL и JWT_SECRET.
4. Выполнить:
   ```bash
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run db:seed
   npm run dev
   ```
5. Открыть http://localhost:3000

## Демо-доступ
- Администратор: `admin@lume.kz` / `Admin123!`
- Сотрудник: `employee@lume.kz` / `Employee123!`

Измените демонстрационные пароли перед публикацией. Регистрация пользователей через API доступна только администратору.

## API
| Метод | Маршрут | Доступ | Назначение |
|---|---|---|---|
| GET | /api/health | Все | Проверка API |
| POST | /api/auth/login | Все | Вход |
| GET | /api/auth/me | Авторизованные | Текущий пользователь |
| POST | /api/auth/register | ADMIN | Создание пользователя |
| GET | /api/products | Авторизованные | Каталог |
| POST | /api/products | ADMIN | Создать товар |
| PUT | /api/products/:id | ADMIN | Изменить товар |
| DELETE | /api/products/:id | ADMIN | Удалить товар |
| POST | /api/stock/move | Авторизованные | Движение товара |
| GET | /api/stock/history | Авторизованные | История операций |

## Структура
`routes` — маршруты; `controllers` — HTTP-обработчики; `services` — бизнес-логика; `middleware` — авторизация и загрузки; `prisma` — схема и seed; `tests` — проверки; `public` — клиент.

## Важные замечания
- Тесты в стартовом комплекте проверяют health-check, 404 и защиту маршрута. Для полного соответствия заданию ПМ 4 нужно расширить комплект до 10 модульных и 10 интеграционных тестов.
- Для продакшена настройте HTTPS, ограниченный список CORS-origin, резервное копирование PostgreSQL и безопасное хранение JWT_SECRET.
- Файл `.env` не добавлять в Git.
