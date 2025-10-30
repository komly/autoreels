"use client";

import { useState, useRef, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import {
  ArrowLeft,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Download,
  Loader2,
  CheckCircle,
} from "lucide-react";
import Link from "next/link";
import Toast, { useToast } from "@/components/Toast";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface SceneVideo {
  id: string;
  videoUrl: string;
  duration: number;
}

interface Scene {
  id: string;
  order: number;
  text: string;
  videos: SceneVideo[];
}

export default function EditorPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const { toast, showToast, hideToast } = useToast();

  const { data: project } = useSWR(`/api/projects/${projectId}`, fetcher);

  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [assembling, setAssembling] = useState(false);
  const [finalVideoUrl, setFinalVideoUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const scenario = project?.scenarios?.find((s: any) => s.isSelected);
  const scenes: Scene[] = scenario?.scenes || [];
  const audioTrack = scenario?.audioTracks?.[0];

  const currentScene = scenes[currentSceneIndex];
  const currentVideo = currentScene?.videos[0];

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
    }
  }, [currentSceneIndex]);

  const handlePlayPause = () => {
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
      audioRef.current?.pause();
    } else {
      videoRef.current.play();
      audioRef.current?.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handlePrevious = () => {
    if (currentSceneIndex > 0) {
      setCurrentSceneIndex(currentSceneIndex - 1);
      setIsPlaying(false);
    }
  };

  const handleNext = () => {
    if (currentSceneIndex < scenes.length - 1) {
      setCurrentSceneIndex(currentSceneIndex + 1);
      setIsPlaying(false);
    }
  };

  const handleVideoEnded = () => {
    if (currentSceneIndex < scenes.length - 1) {
      setCurrentSceneIndex(currentSceneIndex + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const handleAssemble = async () => {
    setAssembling(true);
    try {
      const response = await fetch("/api/video/assemble", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });

      if (!response.ok) throw new Error("Failed to assemble video");

      const finalVideo = await response.json();
      
      showToast("Видео успешно собрано!", "success");
      
      // Save the final video URL
      if (finalVideo.videoUrl) {
        setFinalVideoUrl(finalVideo.videoUrl);
      }
    } catch (error) {
      console.error("Error assembling video:", error);
      showToast("Ошибка при сборке видео", "error");
    } finally {
      setAssembling(false);
    }
  };

  if (!project || !scenario) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <Link
          href={`/project/${projectId}/scenes`}
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Назад к сценам
        </Link>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Video Preview */}
          <div className="lg:col-span-2">
            <div className="bg-black rounded-lg overflow-hidden aspect-[9/16] max-h-[80vh] mx-auto">
              {currentVideo?.videoUrl ? (
                <video
                  ref={videoRef}
                  src={currentVideo.videoUrl}
                  className="w-full h-full object-contain"
                  onEnded={handleVideoEnded}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500">
                  Нет видео
                </div>
              )}
            </div>

            {/* Audio Track (hidden) */}
            {audioTrack?.audioUrl && (
              <audio ref={audioRef} src={audioTrack.audioUrl} />
            )}

            {/* Controls */}
            <div className="bg-gray-800 rounded-lg p-4 mt-4">
              <div className="flex items-center justify-center gap-4 mb-4">
                <button
                  onClick={handlePrevious}
                  disabled={currentSceneIndex === 0}
                  className="p-3 bg-gray-700 rounded-full hover:bg-gray-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <SkipBack className="w-5 h-5 text-white" />
                </button>

                <button
                  onClick={handlePlayPause}
                  className="p-4 bg-purple-600 rounded-full hover:bg-purple-700 transition"
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6 text-white" />
                  ) : (
                    <Play className="w-6 h-6 text-white" />
                  )}
                </button>

                <button
                  onClick={handleNext}
                  disabled={currentSceneIndex === scenes.length - 1}
                  className="p-3 bg-gray-700 rounded-full hover:bg-gray-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <SkipForward className="w-5 h-5 text-white" />
                </button>
              </div>

              <div className="text-center text-gray-400 text-sm">
                Сцена {currentSceneIndex + 1} из {scenes.length}
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">
              Таймлайн
            </h2>

            <div className="space-y-2 mb-6 max-h-[60vh] overflow-y-auto">
              {scenes.map((scene, index) => (
                <button
                  key={scene.id}
                  onClick={() => {
                    setCurrentSceneIndex(index);
                    setIsPlaying(false);
                  }}
                  className={`w-full text-left p-3 rounded-lg transition ${
                    index === currentSceneIndex
                      ? "bg-purple-600 text-white"
                      : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                  }`}
                >
                  <div className="text-xs font-medium mb-1">
                    Сцена {scene.order}
                  </div>
                  <div className="text-sm line-clamp-2">{scene.text}</div>
                </button>
              ))}
            </div>

            {!finalVideoUrl ? (
              <button
                onClick={handleAssemble}
                disabled={assembling}
                className="w-full flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition disabled:opacity-50"
              >
                {assembling ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Сборка...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    Собрать финальное видео
                  </>
                )}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
                  <CheckCircle className="w-5 h-5" />
                  Видео готово!
                </div>
                <a
                  href={finalVideoUrl}
                  download="final-video.mp4"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
                >
                  <Download className="w-5 h-5" />
                  Скачать видео
                </a>
                <button
                  onClick={() => setFinalVideoUrl(null)}
                  className="w-full text-sm text-gray-600 hover:text-gray-900"
                >
                  Собрать заново
                </button>
              </div>
            )}
          </div>
        </div>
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
