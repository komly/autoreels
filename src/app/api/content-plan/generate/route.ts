import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/clerk";
import { prisma } from "@/lib/prisma";
import { openai } from "@ai-sdk/openai";
import { generateObject } from "ai";
import { z } from "zod";

const ContentPlanSchema = z.object({
  topics: z.array(
    z.object({
      id: z.number(),
      title: z.string(),
      description: z.string(),
    })
  ),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { projectId } = await req.json();

    if (!projectId) {
      return NextResponse.json(
        { error: "Project ID is required" },
        { status: 400 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId, userId: user.id },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Check if content plan already exists
    let contentPlan = await prisma.contentPlan.findUnique({
      where: { projectId },
    });

    if (contentPlan) {
      return NextResponse.json(contentPlan);
    }

    // Create pending content plan
    contentPlan = await prisma.contentPlan.create({
      data: {
        projectId,
        topics: [],
        status: "generating",
      },
    });

    // Generate topics using AI
    try {
      const { object } = await generateObject({
        model: openai("gpt-4o"),
        schema: ContentPlanSchema,
        prompt: `Ты - эксперт по созданию вирусного контента для социальных сетей.

Тематика проекта: ${project.theme}

Создай 20 уникальных и захватывающих тем для коротких видео-рилсов (50-60 секунд).

Требования к темам:
1. Каждая тема должна быть интригующей и цепляющей
2. Темы должны быть разнообразными, но в рамках заданной тематики
3. Каждая тема должна иметь потенциал для драматического повествования
4. Темы должны быть конкретными, не общими
5. Каждая тема должна вызывать любопытство

Для каждой темы предоставь:
- id: порядковый номер (1-20)
- title: короткий заголовок темы (5-10 слов)
- description: краткое описание того, о чем будет рилс (2-3 предложения)

Примеры хороших тем:
- "Как евнухи соблазняли женщин в гареме султана"
- "Секретное оружие, которое решило исход Второй мировой"
- "Ученый, который доказал свою теорию ценой собственной жизни"`,
      });

      // Update content plan with generated topics
      contentPlan = await prisma.contentPlan.update({
        where: { id: contentPlan.id },
        data: {
          topics: object.topics,
          status: "completed",
        },
      });

      return NextResponse.json(contentPlan);
    } catch (aiError) {
      // Update status to error
      await prisma.contentPlan.update({
        where: { id: contentPlan.id },
        data: { status: "error" },
      });

      throw aiError;
    }
  } catch (error) {
    console.error("Error generating content plan:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
