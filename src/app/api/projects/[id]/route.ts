import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canEditProject, getSession } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  const { id } = await context.params;
  if (!session || !(await canEditProject(session, id))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();

  const project = await prisma.project.update({
    where: { id },
    data: {
      name: body.name,
      description: body.description,
      notes: body.notes,
      category: body.category,
      status: body.status,
      techStackJson: body.techStackJson,
      techVersionsJson: body.techVersionsJson,
      repoUrl: body.repoUrl,
      prodUrl: body.prodUrl,
      stagingUrl: body.stagingUrl,
      figmaUrl: body.figmaUrl,
      deadline: body.deadline ? new Date(body.deadline) : undefined,
      handoverDate: body.handoverDate ? new Date(body.handoverDate) : undefined,
    },
  });
  return NextResponse.json(project);
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  await prisma.project.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
