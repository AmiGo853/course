# Гостим

Учебное веб-приложение для краткосрочной аренды жилья. Гости ищут квартиры, дома и студии по городу, адресу, датам, цене, вместимости и удобствам. Зарегистрированный пользователь может сохранить объявление, забронировать жильё, посмотреть историю поездок, отменить бронь и оставить отзыв после проживания. С того же аккаунта можно опубликовать собственное жильё.

## Стек технологий

- Фронтенд — React, React Router, Zustand и Vite.
- Бэкенд — Python, FastAPI, Pydantic и SQLAlchemy.
- База данных и миграции — PostgreSQL и Alembic.
- Аутентификация — JWT и Argon2.
- Запуск и раздача статики — Docker Compose и nginx.

## Запуск с Docker Compose

Нужны Docker с командой `docker compose` и Python 3 для генерации локальных секретов. Из корня проекта выполните:

```sh
python3 scripts/init_env.py
docker compose up --build -d
```

В Windows для первой команды также подойдёт `py -3 scripts/init_env.py`. Можно заполнить `.env` вручную по `.env.example`. Используйте случайные шестнадцатеричные значения длиной 64 символа для пароля БД и ключа JWT.

- Приложение — http://localhost:8080
- Интерактивная документация API — http://localhost:8080/api/docs
- Демо-аккаунт — `guest@example.com`, пароль `GostimDemo2026`.

При запуске API применяет миграции Alembic. Пустая база получает семь демонстрационных объявлений. У демо-пользователя есть завершённая поездка и собственная студия.

```sh
docker compose logs api
docker compose exec api alembic current
docker compose exec api alembic upgrade head
docker compose down
```

Том `staydata` хранит данные между перезапусками.

## Запуск для разработки

Нужны PostgreSQL 16+, Python 3.12 и Node.js 22 с npm. Создайте пустую базу и роль с правом создавать объекты в её схеме. В первом терминале WSL/Linux задайте подключение к своей базе, установите зависимости и запустите API.

```sh
export DATABASE_URL='postgresql+psycopg://USER:PASSWORD@127.0.0.1:5432/DB_NAME'
export JWT_SECRET="$(python3 -c 'import secrets; print(secrets.token_hex(32))')"
python3 -m venv .venv
. .venv/bin/activate
cd backend
pip install -r requirements.txt
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload --port 8000
```

Вместо `USER`, `PASSWORD` и `DB_NAME` подставьте свои значения. Для сохранения сессий при перезапуске используйте прежний ключ JWT. Второй терминал:

```sh
cd frontend
npm ci
npm run dev
```

Откройте http://localhost:5173. Vite пересылает запросы `/api` в FastAPI на порт 8000. При запуске через Compose собранный клиент и прокси обслуживает nginx.