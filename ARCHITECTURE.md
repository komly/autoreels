# Архитектура AutoReels

## Обзор

AutoReels - это полнофункциональное приложение для автоматической генерации коротких видео с использованием AI. Приложение построено на Next.js 15 с использованием App Router и следует современным практикам разработки.

## Технологический стек

### Frontend
- **Next.js 15** - React framework с App Router
- **React 19** - UI библиотека
- **TypeScript** - Типизация
- **Tailwind CSS** - Стилизация
- **SWR** - Клиентский data fetching и кэширование
- **Lucide React** - Иконки

### Backend
- **Next.js API Routes** - Serverless API endpoints
- **Prisma ORM** - Database ORM
- **PostgreSQL** - Реляционная база данных

### Authentication
- **Clerk** - Полнофункциональная аутентификация

### AI Services
- **OpenAI GPT-4** - Генерация контент-планов и сценариев
- **Replicate (Flux-dev)** - Генерация изображений 9:16
- **Replicate (Wan 2.2 i2v Fast)** - Быстрая генерация видео 480p, 16fps, 81 кадр (~5 сек)
- **ElevenLabs** - Text-to-Speech
- **Google Gemini Flash Image** (опционально) - Стабильность персонажей

### Storage & Processing
- **Vercel Blob** - Хранение медиафайлов
- **FFmpeg** - Финальная сборка видео

## Структура базы данных

### Основные модели

```prisma
User (через Clerk)
  ↓
Project - Проект пользователя
  ↓
ContentPlanItem - Идеи для рилсов (20 штук)
  ↓
Scenario - Варианты сценариев (5 штук)
  ↓
Scene - Сцены сценария (7 штук по структуре)
  ↓
SceneImage - Изображения сцены (start/end)
SceneVideo - Видео сцены
  ↓
AudioTrack - Озвучка всего сценария
  ↓
FinalVideo - Финальное собранное видео
```

### Статусы

Каждая сущность имеет статус:
- `pending` - Ожидает генерации
- `generating` - В процессе генерации
- `completed` - Успешно завершено
- `error` - Ошибка генерации

## Workflow приложения

### 1. Создание проекта
```
POST /api/projects
→ Создается Project с темой
→ Статус: pending
```

### 2. Генерация контент-плана
```
POST /api/content-plan/generate
→ OpenAI генерирует 20 идей
→ Создается 20 ContentPlanItem
→ Статус Project: content_plan_ready
```

### 3. Выбор идеи и генерация сценариев
```
POST /api/scenario/generate
→ OpenAI генерирует 5 вариантов сценария
→ Используется scenario_prompt.txt как шаблон
→ Создается 5 Scenario с 7 Scene каждый
→ Статус Project: scenarios_ready
```

### 4. Выбор сценария
```
POST /api/scenario/select
→ Помечается один Scenario как isSelected
→ Статус Project: scenario_selected
```

### 5. Генерация изображений
```
POST /api/scene/[id]/generate-images
→ OpenAI создает промпты для изображений
→ Flux-dev генерирует start изображение
→ Flux-dev генерирует end изображение
→ Создается 2 SceneImage (start/end)
→ Статус Scene: pending
```

### 6. Генерация видео
```
POST /api/scene/[id]/generate-video
→ Wan 2.2 i2v Fast создает видео из start и end изображений
→ Параметры: 480p, 16fps, 81 кадр, go_fast режим
→ Длительность: ~5 секунд
→ Создается SceneVideo
→ Статус Scene: completed
```

### 7. Генерация аудио
```
POST /api/audio/generate
→ Объединяется текст всех сцен
→ ElevenLabs генерирует озвучку
→ Создается AudioTrack
```

### 8. Финальная сборка
```
POST /api/video/assemble
→ FFmpeg объединяет все видео сцен
→ Добавляется аудиодорожка
→ Создается FinalVideo
→ Загружается в Vercel Blob
```

## Структура страниц

```
/ - Лендинг
  ↓
/sign-in, /sign-up - Аутентификация (Clerk)
  ↓
/dashboard - Список проектов
  ↓
/dashboard/new - Создание проекта
  ↓
/project/[id]/content-plan - Выбор идеи
  ↓
/project/[id]/scenario - Выбор сценария
  ↓
/project/[id]/scenes - Генерация контента
  ↓
/project/[id]/editor - Предпросмотр и сборка
```

## API Routes

### Projects
- `GET /api/projects` - Список проектов пользователя
- `POST /api/projects` - Создать новый проект
- `GET /api/projects/[id]` - Получить проект со всеми связями
- `DELETE /api/projects/[id]` - Удалить проект

### Content Plan
- `POST /api/content-plan/generate` - Генерация 20 идей
- `GET /api/content-plan/[projectId]` - Получить контент-план

### Scenarios
- `POST /api/scenario/generate` - Генерация 5 сценариев
- `POST /api/scenario/select` - Выбрать сценарий

### Scenes
- `POST /api/scene/[id]/generate-images` - Генерация изображений
- `POST /api/scene/[id]/generate-video` - Генерация видео

### Audio
- `POST /api/audio/generate` - Генерация озвучки

### Video
- `POST /api/video/assemble` - Финальная сборка

## Обработка ошибок

### Клиентская сторона
- Toast уведомления для всех операций
- Индикаторы ошибок с иконками
- Кнопки перегенерации при ошибках
- Автоматическое обновление через SWR

### Серверная сторона
- Try-catch блоки во всех API routes
- Установка статуса `error` в БД
- Сохранение errorMessage для отладки
- Логирование в консоль

### Перегенерация
При повторной попытке:
1. Удаляются старые записи с ошибками
2. Создаются новые записи
3. Запускается генерация заново

## Оптимизация производительности

### Клиент
- SWR для кэширования и автообновления
- Polling каждые 3 секунды на странице генерации
- Lazy loading изображений и видео
- Оптимизация ререндеров через React.memo (при необходимости)

### Сервер
- Serverless функции для масштабируемости
- Prisma connection pooling
- Асинхронная генерация контента
- Streaming responses (при необходимости)

### База данных
- Индексы на userId, projectId, scenarioId
- Cascade delete для связанных записей
- Оптимизированные include запросы

## Безопасность

### Аутентификация
- Clerk middleware для защиты роутов
- Проверка userId во всех API routes
- Защита от несанкционированного доступа

### API Keys
- Все ключи в .env.local
- Не коммитятся в git
- Используются только на сервере

### Валидация
- Zod схемы для AI responses
- TypeScript типизация
- Проверка прав доступа к ресурсам

## Масштабирование

### Горизонтальное
- Serverless функции автоматически масштабируются
- PostgreSQL может быть заменен на managed решение (Supabase, Neon)
- Vercel Blob автоматически масштабируется

### Вертикальное
- Оптимизация SQL запросов
- Кэширование на уровне приложения
- CDN для статических ресурсов

### Очереди (будущее)
- Bull/BullMQ для фоновых задач
- Redis для кэширования
- Webhooks от Replicate вместо polling

## Мониторинг и логирование

### Текущее
- Console.log для отладки
- Error tracking в catch блоках
- Статусы в БД для отслеживания

### Рекомендуемое (production)
- Sentry для error tracking
- Vercel Analytics для метрик
- Custom logging service
- Database monitoring

## Развертывание

### Development
```bash
pnpm dev
```

### Production
```bash
pnpm build
pnpm start
```

### Vercel
```bash
vercel deploy
```

## Будущие улучшения

1. **Webhooks вместо polling** - Replicate поддерживает webhooks
2. **Очереди задач** - Bull/BullMQ для управления генерацией
3. **Кэширование** - Redis для промежуточных результатов
4. **Batch processing** - Генерация нескольких сцен параллельно
5. **Advanced editor** - Тайминги, переходы, эффекты
6. **Templates** - Готовые шаблоны сценариев
7. **Analytics** - Статистика по проектам
8. **Collaboration** - Совместная работа над проектами
9. **Export options** - Разные форматы и разрешения
10. **AI improvements** - Fine-tuning моделей под специфику

## Зависимости

### Production
- next@15.0.3
- react@19.0.0
- @clerk/nextjs@6.7.3
- @prisma/client@6.0.1
- ai@4.0.38
- openai@4.77.0
- replicate@1.0.3
- elevenlabs@0.18.2
- fluent-ffmpeg@2.1.3
- @vercel/blob@0.27.0
- swr@2.2.5
- zod@3.23.8

### Development
- typescript@5
- @types/node@22
- @types/react@19
- prisma@6.0.1
- tailwindcss@3.4.1

## Лицензия

MIT
