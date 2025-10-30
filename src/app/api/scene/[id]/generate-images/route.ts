import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/clerk";
import { prisma } from "@/lib/prisma";
import Replicate from "replicate";
import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN!,
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const scene = await prisma.scene.findUnique({
      where: { id },
      include: {
        scenario: {
          include: {
            project: true,
          },
        },
      },
    });

    if (!scene || scene.scenario.project.userId !== user.id) {
      return NextResponse.json({ error: "Scene not found" }, { status: 404 });
    }

    // Delete existing images if any (for regeneration)
    await prisma.sceneImage.deleteMany({
      where: { sceneId: id },
    });

    // Update scene status
    await prisma.scene.update({
      where: { id },
      data: { status: "generating_images" },
    });

    // Generate image prompts using AI
    const { text: startPrompt } = await generateText({
      model: openai("gpt-4o"),
      prompt: `Создай детальный промпт для генерации изображения на основе этого текста сцены:

"${scene.text}"

Промпт должен быть на английском языке и содержать:
1. Описание главного персонажа/объекта
2. Действие или ситуацию
3. Окружение и атмосферу
4. Стиль изображения (cinematic, realistic, dramatic)

Промпт должен быть конкретным и визуальным. Максимум 2-3 предложения.`,
    });

    const { text: endPrompt } = await generateText({
      model: openai("gpt-4o"),
      prompt: `Создай промпт для конечного кадра сцены, который логически продолжает начальный кадр.

Текст сцены: "${scene.text}"
Начальный промпт: "${startPrompt}"

Конечный кадр должен показывать развитие действия, но персонажи должны оставаться визуально похожими (те же черты лица, одежда, стиль).

Промпт на английском, 2-3 предложения.`,
    });

    // Create start image record
    const startImage = await prisma.sceneImage.create({
      data: {
        sceneId: id,
        type: "start",
        prompt: startPrompt,
        status: "generating",
      },
    });

    // Create end image record
    const endImage = await prisma.sceneImage.create({
      data: {
        sceneId: id,
        type: "end",
        prompt: endPrompt,
        status: "pending", // Will generate after start image is ready
      },
    });

    // Generate start image with Flux-dev
    try {
      const output = await replicate.run("black-forest-labs/flux-dev", {
        input: {
          prompt: startPrompt,
          num_outputs: 1,
          aspect_ratio: "9:16",
          output_format: "png",
          output_quality: 90,
        },
      });

      console.log("Start image output:", output);

      // Extract URL from output - Replicate returns FileOutput objects
      let imageUrl: string;
      if (Array.isArray(output) && output.length > 0) {
        const fileOutput = output[0];
        // FileOutput has a url() method
        imageUrl = typeof fileOutput === "string" 
          ? fileOutput 
          : fileOutput.url();
      } else if (typeof output === "string") {
        imageUrl = output;
      } else {
        throw new Error("Invalid output format from Replicate");
      }

      await prisma.sceneImage.update({
        where: { id: startImage.id },
        data: {
          imageUrl: imageUrl,
          status: "completed",
        },
      });

      // Now generate end image with reference to start image
      // For now, we'll use Flux-dev as well
      // In production, you would use Gemini Flash Image with the start image as reference
      const endOutput = await replicate.run("black-forest-labs/flux-dev", {
        input: {
          prompt: endPrompt,
          num_outputs: 1,
          aspect_ratio: "9:16",
          output_format: "png",
          output_quality: 90,
        },
      });

      console.log("End image output:", endOutput);

      // Extract URL from output - Replicate returns FileOutput objects
      let endImageUrl: string;
      if (Array.isArray(endOutput) && endOutput.length > 0) {
        const fileOutput = endOutput[0];
        // FileOutput has a url() method
        endImageUrl = typeof fileOutput === "string" 
          ? fileOutput 
          : fileOutput.url();
      } else if (typeof endOutput === "string") {
        endImageUrl = endOutput;
      } else {
        throw new Error("Invalid output format from Replicate");
      }

      await prisma.sceneImage.update({
        where: { id: endImage.id },
        data: {
          imageUrl: endImageUrl,
          status: "completed",
        },
      });

      // Update scene status
      await prisma.scene.update({
        where: { id },
        data: { status: "pending" },
      });

      return NextResponse.json({
        startImage: await prisma.sceneImage.findUnique({
          where: { id: startImage.id },
        }),
        endImage: await prisma.sceneImage.findUnique({
          where: { id: endImage.id },
        }),
      });
    } catch (error) {
      console.error("Error generating images:", error);

      await prisma.sceneImage.updateMany({
        where: { sceneId: id },
        data: {
          status: "error",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        },
      });

      await prisma.scene.update({
        where: { id },
        data: { status: "error" },
      });

      throw error;
    }
  } catch (error) {
    console.error("Error in generate-images:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
