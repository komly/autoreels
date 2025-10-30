import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/clerk";
import { prisma } from "@/lib/prisma";
import Replicate from "replicate";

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
        images: true,
      },
    });

    if (!scene || scene.scenario.project.userId !== user.id) {
      return NextResponse.json({ error: "Scene not found" }, { status: 404 });
    }

    const startImage = scene.images.find((img) => img.type === "start");
    const endImage = scene.images.find((img) => img.type === "end");

    if (!startImage?.imageUrl || !endImage?.imageUrl) {
      return NextResponse.json(
        { error: "Images not ready" },
        { status: 400 }
      );
    }

    // Delete existing videos if any (for regeneration)
    await prisma.sceneVideo.deleteMany({
      where: { sceneId: id },
    });

    // Update scene status
    await prisma.scene.update({
      where: { id },
      data: { status: "generating_video" },
    });

    // Create video record
    const video = await prisma.sceneVideo.create({
      data: {
        sceneId: id,
        startImageId: startImage.id,
        endImageId: endImage.id,
        status: "generating",
      },
    });

    try {
      // Generate video using Wan 2.2 i2v Fast
      const output = await replicate.run(
        "wan-video/wan-2.2-i2v-fast" as `${string}/${string}`,
        {
          input: {
            image: startImage.imageUrl,
            last_image: endImage.imageUrl,
            prompt: scene.text,
            go_fast: true,
            num_frames: 81,
            resolution: "480p",
            sample_shift: 12,
            frames_per_second: 16,
            interpolate_output: true,
            lora_scale_transformer: 1,
            lora_scale_transformer_2: 1,
          },
        }
      );

      console.log("Video output:", output);

      // Extract URL from output - Replicate returns FileOutput object
      let videoUrl: string;
      if (typeof output === "string") {
        videoUrl = output;
      } else if (output && typeof output === "object" && "url" in output) {
        // FileOutput has a url() method
        videoUrl = (output as any).url();
      } else {
        throw new Error("Invalid output format from Replicate");
      }

      await prisma.sceneVideo.update({
        where: { id: video.id },
        data: {
          videoUrl: videoUrl,
          status: "completed",
          duration: 5.0, // Default duration, adjust as needed
        },
      });

      await prisma.scene.update({
        where: { id },
        data: { status: "completed" },
      });

      return NextResponse.json(
        await prisma.sceneVideo.findUnique({ where: { id: video.id } })
      );
    } catch (error) {
      console.error("Error generating video:", error);

      await prisma.sceneVideo.update({
        where: { id: video.id },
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
    console.error("Error in generate-video:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
