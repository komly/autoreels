"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, Sparkles, Loader2, CheckCircle } from "lucide-react";
import Link from "next/link";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface Topic {
  id: number;
  title: string;
  description: string;
}

export default function ContentPlanPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const [generating, setGenerating] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);

  const { data: contentPlan, mutate } = useSWR(
    `/api/content-plan/${projectId}`,
    fetcher,
    { refreshInterval: generating ? 2000 : 0 }
  );

  useEffect(() => {
    if (contentPlan?.status === "completed") {
      setGenerating(false);
    }
  }, [contentPlan]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const response = await fetch("/api/content-plan/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });

      if (!response.ok) throw new Error("Failed to generate content plan");

      mutate();
    } catch (error) {
      console.error("Error generating content plan:", error);
      alert("Ошибка при генерации контент-плана");
      setGenerating(false);
    }
  };

  const handleSelectTopic = (topic: Topic) => {
    setSelectedTopic(topic);
  };

  const handleContinue = () => {
    if (selectedTopic) {
      router.push(`/project/${projectId}/scenario?topicId=${selectedTopic.id}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Назад к проектам
        </Link>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Генерация контент-плана
          </h1>
          <p className="text-gray-600">
            AI создаст 20 уникальных тем для ваших рилсов
          </p>
        </div>

        {!contentPlan || contentPlan.status === "pending" ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <Sparkles className="w-16 h-16 text-purple-600 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Готовы создать контент-план?
            </h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              AI проанализирует вашу тематику и создаст 20 захватывающих идей для
              рилсов
            </p>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex items-center gap-2 bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 transition disabled:opacity-50"
            >
              {generating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Генерация...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Сгенерировать темы
                </>
              )}
            </button>
          </div>
        ) : contentPlan.status === "generating" ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <Loader2 className="w-16 h-16 text-purple-600 mx-auto mb-4 animate-spin" />
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Генерация тем...
            </h2>
            <p className="text-gray-600">
              AI создает уникальные идеи для ваших рилсов
            </p>
          </div>
        ) : contentPlan.status === "completed" ? (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {(contentPlan.topics as Topic[]).map((topic) => (
                <button
                  key={topic.id}
                  onClick={() => handleSelectTopic(topic)}
                  className={`bg-white rounded-lg shadow-sm p-6 text-left hover:shadow-md transition border-2 ${
                    selectedTopic?.id === topic.id
                      ? "border-purple-600"
                      : "border-transparent"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-sm font-medium text-purple-600">
                      Тема #{topic.id}
                    </span>
                    {selectedTopic?.id === topic.id && (
                      <CheckCircle className="w-5 h-5 text-purple-600" />
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {topic.title}
                  </h3>
                  <p className="text-sm text-gray-600">{topic.description}</p>
                </button>
              ))}
            </div>

            {selectedTopic && (
              <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
                <div className="container mx-auto flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Выбрана тема:</p>
                    <p className="font-semibold text-gray-900">
                      {selectedTopic.title}
                    </p>
                  </div>
                  <button
                    onClick={handleContinue}
                    className="bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 transition"
                  >
                    Продолжить →
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <p className="text-red-600">Ошибка при генерации контент-плана</p>
            <button
              onClick={handleGenerate}
              className="mt-4 bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition"
            >
              Попробовать снова
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
