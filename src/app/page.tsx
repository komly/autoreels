import Link from "next/link";
import { Video, Sparkles, Zap, Image, Music, Film } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <nav className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Video className="w-8 h-8 text-purple-600" />
            <span className="text-2xl font-bold text-gray-900">AutoReels</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/sign-in"
              className="text-gray-600 hover:text-gray-900 transition"
            >
              Войти
            </Link>
            <Link
              href="/sign-up"
              className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition"
            >
              Начать бесплатно
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-6xl font-bold text-gray-900 mb-6">
            Создавайте вирусные рилсы
            <span className="block text-purple-600 mt-2">с помощью AI</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Полностью автоматизированная платформа для создания профессиональных
            видео-рилсов: от идеи до готового контента за минуты
          </p>
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2 bg-purple-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-purple-700 transition"
          >
            <Sparkles className="w-5 h-5" />
            Создать первый рилс
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-20">
        <h2 className="text-4xl font-bold text-center text-gray-900 mb-16">
          Полный цикл создания контента
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <FeatureCard
            icon={<Sparkles className="w-8 h-8" />}
            title="Генерация идей"
            description="AI создает 20 уникальных тем для рилсов на основе вашей тематики"
          />
          <FeatureCard
            icon={<Zap className="w-8 h-8" />}
            title="Умные сценарии"
            description="5 вариантов сценария с цепляющим хуком и драматургией"
          />
          <FeatureCard
            icon={<Image className="w-8 h-8" />}
            title="Генерация изображений"
            description="Создание визуального ряда с помощью Flux и Gemini"
          />
          <FeatureCard
            icon={<Film className="w-8 h-8" />}
            title="Анимация сцен"
            description="Превращение статичных изображений в динамичное видео"
          />
          <FeatureCard
            icon={<Music className="w-8 h-8" />}
            title="Озвучка"
            description="Профессиональная озвучка с помощью ElevenLabs"
          />
          <FeatureCard
            icon={<Video className="w-8 h-8" />}
            title="Видеоредактор"
            description="Редактируйте и настраивайте финальный результат"
          />
        </div>
      </section>

      {/* How it works */}
      <section className="container mx-auto px-4 py-20 bg-white rounded-3xl my-20">
        <h2 className="text-4xl font-bold text-center text-gray-900 mb-16">
          Как это работает
        </h2>
        <div className="max-w-3xl mx-auto space-y-8">
          <Step
            number={1}
            title="Выберите тематику"
            description="Укажите базовую тему: история, наука, факты и т.д."
          />
          <Step
            number={2}
            title="Получите идеи"
            description="AI сгенерирует 20 готовых тем для рилсов"
          />
          <Step
            number={3}
            title="Выберите сценарий"
            description="Из 5 вариантов выберите лучший сценарий"
          />
          <Step
            number={4}
            title="Генерация контента"
            description="Автоматическое создание изображений, видео и озвучки"
          />
          <Step
            number={5}
            title="Редактирование"
            description="Настройте детали в удобном редакторе"
          />
          <Step
            number={6}
            title="Экспорт"
            description="Скачайте готовый рилс и публикуйте"
          />
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-3xl p-12">
          <h2 className="text-4xl font-bold text-white mb-6">
            Готовы создать свой первый рилс?
          </h2>
          <p className="text-xl text-purple-100 mb-8">
            Присоединяйтесь к тысячам создателей контента
          </p>
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2 bg-white text-purple-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-gray-100 transition"
          >
            Начать сейчас
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 text-center text-gray-600">
        <p>&copy; 2024 AutoReels. Все права защищены.</p>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition">
      <div className="text-purple-600 mb-4">{icon}</div>
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-6 items-start">
      <div className="flex-shrink-0 w-12 h-12 bg-purple-600 text-white rounded-full flex items-center justify-center text-xl font-bold">
        {number}
      </div>
      <div>
        <h3 className="text-2xl font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-600">{description}</p>
      </div>
    </div>
  );
}
