"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Sparkles, Loader2, CheckCircle } from "lucide-react";
import Link from "next/link";

interface Sentence {
  order: number;
  text: string;
}

interface Scenario {
  id: string;
  variantNumber: number;
  hook: string;
  sentences: Sentence[];
  isSelected: boolean;
}

export default function ScenarioPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const projectId = params.id as string;
  const topicId = searchParams.get("topicId");

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [generating, setGenerating] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(
    null
  );
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    if (topicId) {
      handleGenerate();
    }
  }, [topicId]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const response = await fetch("/api/scenario/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, topicId }),
      });

      if (!response.ok) throw new Error("Failed to generate scenarios");

      const data = await response.json();
      setScenarios(data);
    } catch (error) {
      console.error("Error generating scenarios:", error);
      alert("Ошибка при генерации сценариев");
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectScenario = async () => {
    if (!selectedScenario) return;

    setSelecting(true);
    try {
      const response = await fetch(
        `/api/scenario/${selectedScenario.id}/select`,
        {
          method: "PUT",
        }
      );

      if (!response.ok) throw new Error("Failed to select scenario");

      router.push(`/project/${projectId}/scenes`);
    } catch (error) {
      console.error("Error selecting scenario:", error);
      alert("Ошибка при выборе сценария");
    } finally {
      setSelecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <Link
          href={`/project/${projectId}/content-plan`}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Назад к темам
        </Link>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Выбор сценария
          </h1>
          <p className="text-gray-600">
            AI создал 5 вариантов сценария. Выберите лучший
          </p>
        </div>

        {generating ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <Loader2 className="w-16 h-16 text-purple-600 mx-auto mb-4 animate-spin" />
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Генерация сценариев...
            </h2>
            <p className="text-gray-600">
              AI создает 5 уникальных вариантов сценария
            </p>
          </div>
        ) : scenarios.length > 0 ? (
          <>
            <div className="space-y-6 mb-24">
              {scenarios.map((scenario) => (
                <button
                  key={scenario.id}
                  onClick={() => setSelectedScenario(scenario)}
                  className={`w-full bg-white rounded-lg shadow-sm p-6 text-left hover:shadow-md transition border-2 ${
                    selectedScenario?.id === scenario.id
                      ? "border-purple-600"
                      : "border-transparent"
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-sm font-medium text-purple-600">
                      Вариант #{scenario.variantNumber}
                    </span>
                    {selectedScenario?.id === scenario.id && (
                      <CheckCircle className="w-5 h-5 text-purple-600" />
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
                        Хук
                      </p>
                      <p className="text-lg font-semibold text-gray-900">
                        {scenario.hook}
                      </p>
                    </div>

                    {scenario.sentences.map((sentence) => (
                      <div key={sentence.order}>
                        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
                          Предложение {sentence.order}
                        </p>
                        <p className="text-gray-700">{sentence.text}</p>
                      </div>
                    ))}
                  </div>
                </button>
              ))}
            </div>

            {selectedScenario && (
              <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
                <div className="container mx-auto flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Выбран сценарий:</p>
                    <p className="font-semibold text-gray-900">
                      Вариант #{selectedScenario.variantNumber}
                    </p>
                  </div>
                  <button
                    onClick={handleSelectScenario}
                    disabled={selecting}
                    className="bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 transition disabled:opacity-50"
                  >
                    {selecting ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Сохранение...
                      </span>
                    ) : (
                      "Продолжить →"
                    )}
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <Sparkles className="w-16 h-16 text-purple-600 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Готовы создать сценарии?
            </h2>
            <button
              onClick={handleGenerate}
              className="bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 transition"
            >
              Сгенерировать сценарии
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
