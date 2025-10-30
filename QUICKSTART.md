# Быстрый старт

## 1. Установка зависимостей

```bash
pnpm install
```

## 2. Создание базы данных

```bash
createdb autoreels
```

## 3. Настройка переменных окружения

Скопируйте `.env.example` в `.env.local`:

```bash
cp .env.example .env.local
```

Заполните все необходимые ключи:

### Clerk (обязательно)
1. Зарегистрируйтесь на https://clerk.com
2. Создайте новое приложение
3. Скопируйте `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` и `CLERK_SECRET_KEY`

### OpenAI (обязательно)
1. Получите API ключ на https://platform.openai.com/api-keys
2. Добавьте в `OPENAI_API_KEY`

### Replicate (обязательно)
1. Зарегистрируйтесь на https://replicate.com
2. Получите токен на https://replicate.com/account/api-tokens
3. Добавьте в `REPLICATE_API_TOKEN`

### ElevenLabs (обязательно)
1. Зарегистрируйтесь на https://elevenlabs.io
2. Получите API ключ в настройках профиля
3. Добавьте в `ELEVENLABS_API_KEY`

### Vercel Blob (обязательно)
1. Создайте проект на https://vercel.com
2. Добавьте Blob Storage в настройках проекта
3. Скопируйте `BLOB_READ_WRITE_TOKEN`

### Google AI (опционально)
Для использования Gemini Flash Image:
1. Получите ключ на https://makersuite.google.com/app/apikey
2. Добавьте в `GOOGLE_AI_API_KEY`

## 4. Инициализация базы данных

```bash
pnpm db:push
```

## 5. Запуск приложения

```bash
pnpm dev
```

Откройте http://localhost:3000

## 6. Первое использование

1. Зарегистрируйтесь через Clerk
2. Создайте новый проект с темой (например, "история")
3. Дождитесь генерации контент-плана
4. Выберите одну из идей
5. Выберите лучший сценарий из 5 вариантов
6. Сгенерируйте изображения, видео и аудио
7. Перейдите в редактор для предпросмотра
8. Соберите финальное видео

## Возможные проблемы

### Ошибка подключения к базе данных
Проверьте, что PostgreSQL запущен и `DATABASE_URL` правильный.

### Ошибка "Unauthorized"
Проверьте, что ключи Clerk правильно настроены.

### Ошибка генерации изображений/видео
- Проверьте баланс на Replicate
- Убедитесь, что `REPLICATE_API_TOKEN` правильный
- Используйте кнопку "Перегенерировать" при ошибках

### Ошибка генерации аудио
- Проверьте баланс на ElevenLabs
- Убедитесь, что `ELEVENLABS_API_KEY` правильный

### FFmpeg не найден
Установите FFmpeg:
```bash
# macOS
brew install ffmpeg

# Ubuntu/Debian
sudo apt-get install ffmpeg

# Windows
# Скачайте с https://ffmpeg.org/download.html
```

## Полезные команды

```bash
# Просмотр базы данных
pnpm db:studio

# Очистка и пересоздание базы
pnpm db:push --force-reset

# Проверка линтинга
pnpm lint

# Сборка для продакшн
pnpm build
```

## Поддержка

При возникновении проблем:
1. Проверьте логи в консоли браузера и терминале
2. Убедитесь, что все API ключи валидны
3. Проверьте баланс на всех сервисах
4. Используйте кнопки перегенерации при ошибках
