"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, Image as ImageIcon, Video, Loader2, CheckCircle, Music, AlertCircle, RefreshCw } from "lucide-react";
import Link from "next/link";
import ProgressBar from "@/components/ProgressBar";
import Toast, { useToast } from "@/components/Toast";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface Scene {
  id: string;
  order: number;
  text: string;
  status: string;
  images: Array<{
    id: string;
    type: string;
    imageUrl: string | null;
    status: string;
  }>;
  videos: Array<{
    id: string;
    videoUrl: string | null;
    status: string;
  }>;
}

export default function ScenesPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const { toast, showToast, hideToast } = useToast();

  const { data: project, mutate } = useSWR(
    `/api/projects/${projectId}`,
    fetcher,
    { refreshInterval: 3000 }
  );

  const [generatingImages, setGeneratingImages] = useState<Set<string>>(
    new Set()
  );
  const [generatingVideos, setGeneratingVideos] = useState<Set<string>>(
    new Set()
  );
  const [generatingAudio, setGeneratingAudio] = useState(false);

  const scenario = project?.scenarios?.find((s: any) => s.isSelected);
  const scenes: Scene[] = scenario?.scenes || [];

  const handleGenerateImages = async (sceneId: string) => {
    setGeneratingImages((prev) => new Set(prev).add(sceneId));
    try {
      const response = await fetch(`/api/scene/${sceneId}/generate-images`, {
        method: "POST",
      });

      if (!response.ok) throw new Error("Failed to generate images");

      showToast("Изображения успешно сгенерированы", "success");
      mutate();
    } catch (error) {
      console.error("Error generating images:", error);
      showToast("Ошибка при генерации изображений", "error");
    } finally {
      setGeneratingImages((prev) => {
        const next = new Set(prev);
        next.delete(sceneId);
        return next;
      });
    }
  };

  const handleGenerateVideo = async (sceneId: string) => {
    setGeneratingVideos((prev) => new Set(prev).add(sceneId));
    try {
      const response = await fetch(`/api/scene/${sceneId}/generate-video`, {
        method: "POST",
      });

      if (!response.ok) throw new Error("Failed to generate video");

      showToast("Видео успешно сгенерировано", "success");
      mutate();
    } catch (error) {
      console.error("Error generating video:", error);
      showToast("Ошибка при генерации видео", "error");
    } finally {
      setGeneratingVideos((prev) => {
        const next = new Set(prev);
        next.delete(sceneId);
        return next;
      });
    }
  };

  const handleGenerateAllImages = async () => {
    for (const scene of scenes) {
      if (scene.images.length === 0) {
        await handleGenerateImages(scene.id);
      }
    }
  };

  const handleGenerateAllVideos = async () => {
    for (const scene of scenes) {
      const hasImages = scene.images.every((img) => img.status === "completed");
      if (hasImages && scene.videos.length === 0) {
        await handleGenerateVideo(scene.id);
      }
    }
  };

  const handleGenerateAudio = async () => {
    if (!scenario) return;

    setGeneratingAudio(true);
    try {
      const response = await fetch("/api/audio/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioId: scenario.id }),
      });

      if (!response.ok) throw new Error("Failed to generate audio");

      showToast("Аудио успешно сгенерировано", "success");
      mutate();
    } catch (error) {
      console.error("Error generating audio:", error);
      showToast("Ошибка при генерации аудио", "error");
    } finally {
      setGeneratingAudio(false);
    }
  };

  const allImagesReady = scenes.every((scene) =>
    scene.images.every((img) => img.status === "completed")
  );

  const allVideosReady = scenes.every((scene) =>
    scene.videos.some((vid) => vid.status === "completed")
  );

  const audioReady = scenario?.audioTracks?.some(
    (track: any) => track.status === "completed"
  );
  
  const audioError = scenario?.audioTracks?.some(
    (track: any) => track.status === "error"
  );

  const canProceedToEditor = allImagesReady && allVideosReady && audioReady;

  // Calculate progress
  const completedImages = scenes.filter((scene) =>
    scene.images.every((img) => img.status === "completed")
  ).length;
  const completedVideos = scenes.filter((scene) =>
    scene.videos.some((vid) => vid.status === "completed")
  ).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <Link
          href={`/project/${projectId}/scenario`}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Назад к сценарию
        </Link>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Генерация контента
          </h1>
          <p className="text-gray-600 mb-4">
            Создайте изображения, видео и аудио для каждой сцены
          </p>
          
          {/* Progress indicators */}
          <div className="grid md:grid-cols-3 gap-4 mt-6">
            <ProgressBar
              current={completedImages}
              total={scenes.length}
              label="Изображения"
            />
            <ProgressBar
              current={completedVideos}
              total={scenes.length}
              label="Видео"
            />
            <ProgressBar
              current={audioReady ? 1 : 0}
              total={1}
              label="Аудио"
            />
          </div>
        </div>

        {/* Bulk Actions */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Массовые действия
          </h2>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={handleGenerateAllImages}
              disabled={allImagesReady}
              className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ImageIcon className="w-5 h-5" />
              Сгенерировать все изображения
            </button>
            <button
              onClick={handleGenerateAllVideos}
              disabled={!allImagesReady || allVideosReady}
              className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Video className="w-5 h-5" />
              Сгенерировать все видео
            </button>
            <div className="flex flex-col gap-2">
              {audioReady && scenario?.audioTracks?.[0]?.audioUrl ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
                    <CheckCircle className="w-5 h-5" />
                    Аудио готово
                  </div>
                  <audio 
                    controls 
                    className="w-full"
                    src={scenario.audioTracks[0].audioUrl}
                  />
                  <button
                    onClick={handleGenerateAudio}
                    disabled={generatingAudio}
                    className="flex items-center justify-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition text-sm disabled:opacity-50"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Перегенерировать
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={handleGenerateAudio}
                    disabled={generatingAudio}
                    className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {generatingAudio ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Генерация...
                      </>
                    ) : audioError ? (
                      <>
                        <RefreshCw className="w-5 h-5" />
                        Перегенерировать аудио
                      </>
                    ) : (
                      <>
                        <Music className="w-5 h-5" />
                        Сгенерировать аудио
                      </>
                    )}
                  </button>
                  {audioError && (
                    <div className="flex items-center gap-2 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>Ошибка: проверьте API ключ ElevenLabs</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Scenes */}
        <div className="space-y-6">
          {scenes.map((scene) => (
            <SceneCard
              key={scene.id}
              scene={scene}
              onGenerateImages={() => handleGenerateImages(scene.id)}
              onGenerateVideo={() => handleGenerateVideo(scene.id)}
              generatingImages={generatingImages.has(scene.id)}
              generatingVideo={generatingVideos.has(scene.id)}
            />
          ))}
        </div>

        {/* Continue Button */}
        {canProceedToEditor && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
            <div className="container mx-auto flex items-center justify-between">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="w-5 h-5" />
                <span className="font-semibold">Весь контент готов!</span>
              </div>
              <button
                onClick={() => router.push(`/project/${projectId}/editor`)}
                className="bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 transition"
              >
                Перейти к редактору →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Toast notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={hideToast}
        />
      )}
    </div>
  );
}

function SceneCard({
  scene,
  onGenerateImages,
  onGenerateVideo,
  generatingImages,
  generatingVideo,
}: {
  scene: Scene;
  onGenerateImages: () => void;
  onGenerateVideo: () => void;
  generatingImages: boolean;
  generatingVideo: boolean;
}) {
  const startImage = scene.images.find((img) => img.type === "start");
  const endImage = scene.images.find((img) => img.type === "end");
  const video = scene.videos[0];

  const imagesReady =
    startImage?.status === "completed" && endImage?.status === "completed";
  const videoReady = video?.status === "completed";
  const imagesError = startImage?.status === "error" || endImage?.status === "error";
  const videoError = video?.status === "error";

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="mb-4">
        <span className="text-sm font-medium text-purple-600">
          Сцена #{scene.order}
        </span>
        <p className="text-gray-900 mt-1">{scene.text}</p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {/* Images */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Изображения
          </h3>
          {scene.images.length === 0 || imagesError ? (
            <div className="space-y-2">
              {imagesError && (
                <div className="flex items-center gap-2 text-red-600 text-sm mb-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>Ошибка генерации</span>
                </div>
              )}
              <button
                onClick={onGenerateImages}
                disabled={generatingImages}
                className="w-full bg-purple-100 text-purple-700 px-4 py-2 rounded-lg hover:bg-purple-200 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {generatingImages ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Генерация...
                  </>
                ) : imagesError ? (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Перегенерировать
                  </>
                ) : (
                  "Сгенерировать"
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {startImage?.imageUrl && (
                <img
                  src={startImage.imageUrl}
                  alt="Start"
                  className="w-full rounded-lg"
                />
              )}
              {endImage?.imageUrl && (
                <img
                  src={endImage.imageUrl}
                  alt="End"
                  className="w-full rounded-lg"
                />
              )}
              {startImage?.status === "generating" || endImage?.status === "generating" ? (
                <div className="flex items-center justify-center gap-2 text-purple-600 py-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Генерация...</span>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Video */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Видео</h3>
          {!imagesReady ? (
            <div className="text-sm text-gray-500">
              Сначала создайте изображения
            </div>
          ) : !video || videoError ? (
            <div className="space-y-2">
              {videoError && (
                <div className="flex items-center gap-2 text-red-600 text-sm mb-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>Ошибка генерации</span>
                </div>
              )}
              <button
                onClick={onGenerateVideo}
                disabled={generatingVideo}
                className="w-full bg-blue-100 text-blue-700 px-4 py-2 rounded-lg hover:bg-blue-200 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {generatingVideo ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Генерация...
                  </>
                ) : videoError ? (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Перегенерировать
                  </>
                ) : (
                  "Сгенерировать"
                )}
              </button>
            </div>
          ) : video.status === "generating" ? (
            <div className="flex items-center justify-center gap-2 text-blue-600">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Генерация...</span>
            </div>
          ) : video.videoUrl ? (
            <video
              src={video.videoUrl}
              controls
              className="w-full rounded-lg"
            />
          ) : null}
        </div>

        {/* Status */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Статус</h3>
          <div className="space-y-2">
            <StatusBadge
              label="Изображения"
              status={imagesError ? "error" : imagesReady ? "completed" : "pending"}
            />
            <StatusBadge
              label="Видео"
              status={videoError ? "error" : videoReady ? "completed" : "pending"}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({
  label,
  status,
}: {
  label: string;
  status: "pending" | "completed" | "error";
}) {
  return (
    <div
      className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
        status === "completed"
          ? "bg-green-100 text-green-700"
          : status === "error"
          ? "bg-red-100 text-red-700"
          : "bg-gray-100 text-gray-600"
      }`}
    >
      {status === "completed" ? (
        <CheckCircle className="w-4 h-4" />
      ) : status === "error" ? (
        <AlertCircle className="w-4 h-4" />
      ) : (
        <div className="w-4 h-4 border-2 border-gray-400 rounded-full" />
      )}
      <span>{label}</span>
    </div>
  );
}
