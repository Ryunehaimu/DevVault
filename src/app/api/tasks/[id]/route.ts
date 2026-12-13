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
  const existing = await prisma.task.findUnique({
    where: { id },
    select: { projectId: true },
  });
  if (!existing || !(await canEditProject(session, existing.projectId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const task = await prisma.task.update({
    where: { id },
    data: {
      title: body.title,
      description: body.description,
      status: body.status,
      priority: body.priority,
      tag: body.tag,
      sprint: body.sprint,
      dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
      assigneeInitials: body.assigneeInitials,
      checklistJson: body.checklistJson,
      orderIndex: body.orderIndex,
    },
  });
  return NextResponse.json(task);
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
  const existing = await prisma.task.findUnique({
    where: { id },
    select: { projectId: true },
  });
  if (!existing || !(await canEditProject(session, existing.projectId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await prisma.task.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
