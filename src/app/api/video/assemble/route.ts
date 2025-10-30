import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/clerk";
import { prisma } from "@/lib/prisma";
import { put } from "@vercel/blob";
import ffmpeg from "fluent-ffmpeg";
import { writeFile, unlink, mkdir } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import { existsSync } from "fs";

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
      include: {
        scenarios: {
          where: { isSelected: true },
          include: {
            scenes: {
              include: {
                videos: true,
              },
              orderBy: { order: "asc" },
            },
            audioTracks: true,
          },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const scenario = project.scenarios[0];
    if (!scenario) {
      return NextResponse.json(
        { error: "No scenario selected" },
        { status: 400 }
      );
    }

    // Create final video record
    const finalVideo = await prisma.finalVideo.create({
      data: {
        projectId,
        status: "rendering",
      },
    });

    try {
      // Create temp directory
      const tempDir = join(tmpdir(), `autoreels-${projectId}`);
      if (!existsSync(tempDir)) {
        await mkdir(tempDir, { recursive: true });
      }

      // Download all scene videos
      const videoFiles: string[] = [];
      for (const scene of scenario.scenes) {
        const video = scene.videos[0];
        if (!video?.videoUrl) {
          throw new Error(`Missing video for scene ${scene.order}`);
        }

        const videoPath = join(tempDir, `scene-${scene.order}.mp4`);
        const response = await fetch(video.videoUrl);
        const buffer = await response.arrayBuffer();
        await writeFile(videoPath, Buffer.from(buffer));
        videoFiles.push(videoPath);
      }

      // Download audio
      const audioTrack = scenario.audioTracks[0];
      let audioPath: string | null = null;
      
      console.log("Audio track:", audioTrack);
      
      if (audioTrack?.audioUrl) {
        console.log("Downloading audio from:", audioTrack.audioUrl);
        audioPath = join(tempDir, "audio.mp3");
        const response = await fetch(audioTrack.audioUrl);
        const buffer = await response.arrayBuffer();
        await writeFile(audioPath, Buffer.from(buffer));
        console.log("Audio saved to:", audioPath, "Size:", buffer.byteLength);
      } else {
        console.log("No audio track found!");
      }

      // Create concat file for ffmpeg
      const concatFilePath = join(tempDir, "concat.txt");
      const concatContent = videoFiles
        .map((file) => `file '${file}'`)
        .join("\n");
      await writeFile(concatFilePath, concatContent);

      // Output file
      const outputPath = join(tempDir, "final.mp4");

      // Assemble video with ffmpeg
      await new Promise<void>((resolve, reject) => {
        let command = ffmpeg();

        console.log("Starting FFmpeg assembly...");
        console.log("Video concat file:", concatFilePath);
        console.log("Audio path:", audioPath);

        // Add video input
        command = command
          .input(concatFilePath)
          .inputOptions(["-f concat", "-safe 0"]);

        // Add audio if available
        if (audioPath) {
          console.log("Adding audio to FFmpeg command");
          command = command.input(audioPath);
          
          // Map both video and audio streams
          command = command
            .outputOptions([
              "-map 0:v:0", // Video from first input (concatenated videos)
              "-map 1:a:0", // Audio from second input (audio file)
              "-c:v libx264",
              "-preset fast",
              "-crf 23",
              "-pix_fmt yuv420p",
              "-c:a aac",
              "-b:a 192k",
              "-shortest", // End when shortest stream ends
            ]);
        } else {
          console.log("No audio - video only");
          // No audio, just copy video
          command = command.outputOptions([
            "-c:v libx264",
            "-preset fast",
            "-crf 23",
            "-pix_fmt yuv420p",
          ]);
        }

        command
          .output(outputPath)
          .on("start", (commandLine) => {
            console.log("FFmpeg command:", commandLine);
          })
          .on("progress", (progress) => {
            console.log("Processing:", progress.percent, "%");
          })
          .on("end", () => {
            console.log("FFmpeg finished successfully");
            resolve();
          })
          .on("error", (err: Error) => {
            console.error("FFmpeg error:", err);
            reject(err);
          })
          .run();
      });

      // Upload to Vercel Blob
      const finalVideoBuffer = await require("fs/promises").readFile(outputPath);
      const blob = await put(
        `videos/${projectId}-${Date.now()}.mp4`,
        finalVideoBuffer,
        {
          access: "public",
          contentType: "video/mp4",
        }
      );

      // Clean up temp files
      for (const file of videoFiles) {
        await unlink(file).catch(() => {});
      }
      if (audioPath) {
        await unlink(audioPath).catch(() => {});
      }
      await unlink(concatFilePath).catch(() => {});
      await unlink(outputPath).catch(() => {});

      // Update final video record
      const updatedFinalVideo = await prisma.finalVideo.update({
        where: { id: finalVideo.id },
        data: {
          videoUrl: blob.url,
          status: "completed",
          duration: scenario.scenes.reduce(
            (sum, scene) => sum + (scene.videos[0]?.duration || 5),
            0
          ),
        },
      });

      return NextResponse.json(updatedFinalVideo);
    } catch (error) {
      console.error("Error assembling video:", error);

      await prisma.finalVideo.update({
        where: { id: finalVideo.id },
        data: {
          status: "error",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        },
      });

      throw error;
    }
  } catch (error) {
    console.error("Error in assemble video:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
