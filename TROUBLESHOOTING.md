# Решение проблем

## Видео без звука

### Причина
Аудио не сгенерировалось из-за ошибки API ElevenLabs (обычно 401 - неверный ключ).

### Решение

1. **Проверьте API ключ ElevenLabs**
   
   Откройте `.env.local` и убедитесь, что ключ правильный:
   ```env
   ELEVENLABS_API_KEY=your_actual_key_here
   ```

2. **Получите правильный ключ**
   
   - Зайдите на https://elevenlabs.io
   - Войдите в аккаунт
   - Перейдите в Profile Settings → API Keys
   - Скопируйте ключ

3. **Перезапустите сервер**
   ```bash
   # Остановите сервер (Ctrl+C)
   pnpm dev
   ```

4. **Перегенерируйте аудио**
   
   - Откройте страницу `/project/[id]/scenes`
   - Нажмите кнопку "Перегенерировать аудио"
   - Дождитесь завершения

5. **Соберите видео заново**
   
   - Перейдите в редактор
   - Нажмите "Собрать финальное видео"
   - Скачайте готовое видео со звуком

### Проверка логов

Посмотрите логи в терминале при сборке видео:
```
Audio track: { ... status: 'completed', audioUrl: 'https://...' }
Audio path: /tmp/autoreels-.../audio.mp3
Adding audio to FFmpeg command
```

Если видите `status: 'error'` или `Audio path: null` - аудио не сгенерировано.

## Ошибка генерации изображений

### Причина
Неверный API токен Replicate или недостаточно средств.

### Решение

1. Проверьте `REPLICATE_API_TOKEN` в `.env.local`
2. Проверьте баланс на https://replicate.com/account/billing
3. Используйте кнопку "Перегенерировать" на странице сцен

## Ошибка генерации видео

### Причина
- Изображения не готовы
- Неверный API токен Replicate
- Модель Wan 2.2 недоступна

### Решение

1. Убедитесь, что оба изображения (start/end) сгенерированы
2. Проверьте API токен Replicate
3. Используйте кнопку "Перегенерировать"

## FFmpeg не найден

### Причина
FFmpeg не установлен в системе.

### Решение

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install ffmpeg
```

**Windows:**
1. Скачайте с https://ffmpeg.org/download.html
2. Добавьте в PATH

## База данных не подключается

### Причина
PostgreSQL не запущен или неверный `DATABASE_URL`.

### Решение

1. **Проверьте PostgreSQL:**
   ```bash
   # macOS
   brew services list
   brew services start postgresql
   
   # Ubuntu
   sudo systemctl status postgresql
   sudo systemctl start postgresql
   ```

2. **Проверьте DATABASE_URL:**
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/autoreels"
   ```

3. **Пересоздайте базу:**
   ```bash
   dropdb autoreels
   createdb autoreels
   pnpm db:push
   ```

## Clerk аутентификация не работает

### Причина
Неверные ключи или URL не настроены.

### Решение

1. Проверьте ключи в `.env.local`:
   ```env
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   ```

2. В Clerk Dashboard настройте URLs:
   - Development: `http://localhost:3000`
   - Sign-in URL: `/sign-in`
   - Sign-up URL: `/sign-up`
   - After sign-in: `/dashboard`

## Vercel Blob ошибки

### Причина
Неверный токен или превышен лимит.

### Решение

1. Проверьте `BLOB_READ_WRITE_TOKEN` в `.env.local`
2. Проверьте лимиты на https://vercel.com/dashboard
3. Очистите старые файлы в Blob Storage

## Общие советы

### Очистка временных файлов
```bash
# macOS/Linux
rm -rf /tmp/autoreels-*
```

### Просмотр логов
Все ошибки логируются в консоль терминала. Следите за:
- `console.log()` - информация
- `console.error()` - ошибки
- FFmpeg команды и прогресс

### Пересоздание проекта
Если проект сломан:
1. Удалите проект через UI
2. Создайте новый
3. Пройдите весь workflow заново

### Проверка статусов
Используйте Prisma Studio для просмотра данных:
```bash
pnpm db:studio
```

Проверьте статусы:
- `pending` - ожидает
- `generating` - в процессе
- `completed` - готово
- `error` - ошибка

## Получение помощи

1. Проверьте логи в терминале
2. Проверьте статусы в Prisma Studio
3. Проверьте балансы на всех сервисах
4. Проверьте все API ключи
5. Перезапустите dev сервер
