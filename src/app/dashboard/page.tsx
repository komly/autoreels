import { getCurrentUser } from "@/lib/clerk";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus, Video, Clock, CheckCircle } from "lucide-react";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      contentPlan: true,
      scenarios: {
        where: { isSelected: true },
        take: 1,
      },
      finalVideos: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Мои проекты</h1>
          <p className="text-gray-600 mt-1">
            Создавайте и управляйте своими рилсами
          </p>
        </div>
        <Link
          href="/dashboard/new"
          className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
        >
          <Plus className="w-5 h-5" />
          Новый проект
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-20">
          <Video className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Нет проектов
          </h2>
          <p className="text-gray-600 mb-6">
            Создайте свой первый рилс прямо сейчас
          </p>
          <Link
            href="/dashboard/new"
            className="inline-flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
          >
            <Plus className="w-5 h-5" />
            Создать проект
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project }: { project: any }) {
  const getStatusInfo = () => {
    if (project.finalVideos[0]?.status === "completed") {
      return {
        icon: <CheckCircle className="w-5 h-5" />,
        text: "Завершен",
        color: "text-green-600 bg-green-50",
      };
    }
    if (project.scenarios.length > 0) {
      return {
        icon: <Clock className="w-5 h-5" />,
        text: "В процессе",
        color: "text-blue-600 bg-blue-50",
      };
    }
    return {
      icon: <Clock className="w-5 h-5" />,
      text: "Черновик",
      color: "text-gray-600 bg-gray-50",
    };
  };

  const status = getStatusInfo();

  return (
    <Link
      href={`/project/${project.id}`}
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition p-6 border border-gray-200"
    >
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-xl font-semibold text-gray-900 line-clamp-2">
          {project.title}
        </h3>
        <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm ${status.color}`}>
          {status.icon}
          <span>{status.text}</span>
        </div>
      </div>
      <p className="text-gray-600 mb-4 line-clamp-2">{project.theme}</p>
      <div className="text-sm text-gray-500">
        Обновлен {new Date(project.updatedAt).toLocaleDateString("ru-RU")}
      </div>
    </Link>
  );
}
