import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canEditProject, getSession } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  const existing = await prisma.document.findUnique({
    where: { id },
    select: { projectId: true },
  });
  if (!existing || !(await canEditProject(session, existing.projectId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const doc = await prisma.document.update({
    where: { id },
    data: {
      title: body.title,
      category: body.category,
      contentMarkdown: body.contentMarkdown,
      filePath: body.filePath,
      isClientVisible: body.isClientVisible,
      metaJson: body.metaJson,
      updatedBy: session.name,
    },
  });
  return NextResponse.json(doc);
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  const existing = await prisma.document.findUnique({
    where: { id },
    select: { projectId: true },
  });
  if (!existing || !(await canEditProject(session, existing.projectId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await prisma.document.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
