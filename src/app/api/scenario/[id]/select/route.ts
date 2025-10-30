import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/clerk";
import { prisma } from "@/lib/prisma";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const scenario = await prisma.scenario.findUnique({
      where: { id },
      include: { project: true },
    });

    if (!scenario || scenario.project.userId !== user.id) {
      return NextResponse.json(
        { error: "Scenario not found" },
        { status: 404 }
      );
    }

    // Deselect all other scenarios for this project
    await prisma.scenario.updateMany({
      where: { projectId: scenario.projectId },
      data: { isSelected: false, status: "generated" },
    });

    // Select this scenario
    const updatedScenario = await prisma.scenario.update({
      where: { id },
      data: { isSelected: true, status: "selected" },
    });

    // Create scenes from scenario sentences
    const sentences = updatedScenario.sentences as any[];
    
    // Create hook scene (order 0)
    await prisma.scene.create({
      data: {
        scenarioId: updatedScenario.id,
        order: 0,
        text: updatedScenario.hook,
        status: "pending",
      },
    });

    // Create scenes for each sentence
    await Promise.all(
      sentences.map((sentence) =>
        prisma.scene.create({
          data: {
            scenarioId: updatedScenario.id,
            order: sentence.order,
            text: sentence.text,
            status: "pending",
          },
        })
      )
    );

    return NextResponse.json(updatedScenario);
  } catch (error) {
    console.error("Error selecting scenario:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
