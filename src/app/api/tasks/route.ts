import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canEditProject, getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  if (!(await canEditProject(session, body.projectId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const task = await prisma.task.create({
    data: {
      projectId: body.projectId,
      title: body.title,
      description: body.description || null,
      status: body.status || "BACKLOG",
      priority: body.priority || "MEDIUM",
      tag: body.tag || "Frontend",
      sprint: body.sprint || "Sprint 1",
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      assigneeInitials: body.assigneeInitials || session.avatarInitials,
      checklistJson: body.checklistJson || [],
      orderIndex: body.orderIndex ?? 0,
    },
  });
  return NextResponse.json(task, { status: 201 });
}
