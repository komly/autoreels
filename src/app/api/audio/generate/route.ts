import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/clerk";
import { prisma } from "@/lib/prisma";
import { ElevenLabsClient } from "elevenlabs";
import { put } from "@vercel/blob";

const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY!,
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { scenarioId, voiceId } = await req.json();

    if (!scenarioId) {
      return NextResponse.json(
        { error: "Scenario ID is required" },
        { status: 400 }
      );
    }

    const scenario = await prisma.scenario.findUnique({
      where: { id: scenarioId },
      include: {
        project: true,
        scenes: {
          orderBy: { order: "asc" },
        },
      },
    });

    if (!scenario || scenario.project.userId !== user.id) {
      return NextResponse.json(
        { error: "Scenario not found" },
        { status: 404 }
      );
    }

    // Delete existing audio tracks if any (for regeneration)
    await prisma.audioTrack.deleteMany({
      where: { scenarioId },
    });

    // Combine all scene texts
    const fullText = scenario.scenes.map((scene) => scene.text).join(" ");

    // Create audio track record
    // Using "Adam" - deep, authoritative male voice perfect for narration
    const audioTrack = await prisma.audioTrack.create({
      data: {
        scenarioId,
        text: fullText,
        voiceId: voiceId || "pNInz6obpgDQGcFmaJgB", // Adam - deep male narrator voice
        status: "generating",
      },
    });

    try {
      // Generate audio with ElevenLabs
      const audio = await elevenlabs.textToSpeech.convert(
        audioTrack.voiceId,
        {
          text: fullText,
          model_id: "eleven_multilingual_v2",
        }
      );

      // Convert stream to buffer
      const chunks: Uint8Array[] = [];
      for await (const chunk of audio) {
        chunks.push(chunk);
      }
      const audioBuffer = Buffer.concat(chunks);

      // Upload to Vercel Blob
      const blob = await put(
        `audio/${scenarioId}-${Date.now()}.mp3`,
        audioBuffer,
        {
          access: "public",
          contentType: "audio/mpeg",
        }
      );

      // Update audio track with URL
      await prisma.audioTrack.update({
        where: { id: audioTrack.id },
        data: {
          audioUrl: blob.url,
          status: "completed",
          duration: 50.0, // Approximate, you can calculate actual duration
        },
      });

      return NextResponse.json(
        await prisma.audioTrack.findUnique({ where: { id: audioTrack.id } })
      );
    } catch (error) {
      console.error("Error generating audio:", error);

      await prisma.audioTrack.update({
        where: { id: audioTrack.id },
        data: {
          status: "error",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        },
      });

      throw error;
    }
  } catch (error) {
    console.error("Error in generate audio:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
