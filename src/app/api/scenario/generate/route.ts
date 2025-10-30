import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/clerk";
import { prisma } from "@/lib/prisma";
import { openai } from "@ai-sdk/openai";
import { generateObject } from "ai";
import { z } from "zod";
import { readFile } from "fs/promises";
import { join } from "path";

const ScenarioSchema = z.object({
  scenarios: z.array(
    z.object({
      hook: z.string(),
      sentences: z.array(
        z.object({
          order: z.number(),
          text: z.string(),
        })
      ),
    })
  ),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { projectId, topicId } = await req.json();

    if (!projectId || !topicId) {
      return NextResponse.json(
        { error: "Project ID and Topic ID are required" },
        { status: 400 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId, userId: user.id },
      include: { contentPlan: true },
    });

    if (!project || !project.contentPlan) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const topics = project.contentPlan.topics as any[];
    const selectedTopic = topics.find((t) => t.id === parseInt(topicId));

    if (!selectedTopic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    // Read scenario prompt template
    const scenarioPromptPath = join(process.cwd(), "scenario_prompt.txt");
    const scenarioTemplate = await readFile(scenarioPromptPath, "utf-8");

    // Generate 5 scenario variants using AI
    const { object } = await generateObject({
      model: openai("gpt-4o"),
      schema: ScenarioSchema,
      prompt: `${scenarioTemplate}

ТЕМА ДЛЯ СЦЕНАРИЯ:
Название: ${selectedTopic.title}
Описание: ${selectedTopic.description}

Создай 5 различных вариантов сценария для этой темы, строго следуя структуре и правилам из инструкции выше.

Каждый сценарий должен содержать:
- hook: мощный цепляющий вопрос
- sentences: массив из 7 предложений, каждое с полями order (1-7) и text

Важно:
1. Каждый вариант должен быть уникальным по подходу к теме
2. Строго следуй структуре: хук + 7 предложений
3. Ответ на хук только в 7-м предложении
4. Используй конкретику, избегай общих фраз
5. Короткие динамичные предложения (максимум 1.5 строки)`,
    });

    // Save all 5 scenarios to database
    const scenarios = await Promise.all(
      object.scenarios.map((scenario, index) =>
        prisma.scenario.create({
          data: {
            projectId,
            variantNumber: index + 1,
            hook: scenario.hook,
            sentences: scenario.sentences,
            status: "generated",
            isSelected: false,
          },
        })
      )
    );

    return NextResponse.json(scenarios);
  } catch (error) {
    console.error("Error generating scenarios:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
