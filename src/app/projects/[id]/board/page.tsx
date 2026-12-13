import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canEditProject, getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { ProjectHeader } from "@/components/ProjectHeader";
import { KanbanBoardClient, type TaskItem } from "@/components/KanbanBoardClient";


export default async function ProjectBoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const [project, admins] = await Promise.all([
    prisma.project.findUnique({
      where: { id },
      include: {
        tasks: { orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }] },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarInitials: true,
                role: true,
              },
            },
          },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: "SUPER_ADMIN" },
      select: { id: true, name: true, avatarInitials: true, role: true },
    }),
  ]);

  if (!project) notFound();
  if (session.role === "CLIENT" && project.clientId !== session.clientId) {
    redirect("/");
  }

  const serializedTasks: TaskItem[] = project.tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    tag: t.tag,
    sprint: t.sprint || "Sprint 1",
    dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    assigneeInitials: t.assigneeInitials,
    checklistJson: Array.isArray(t.checklistJson)
      ? (t.checklistJson as Array<{ id: string; text: string; done: boolean }>)
      : null,
  }));

  const hasEditAccess = await canEditProject(session, project.id);
  const isMaskedReadOnly = session.role === "COLLABORATOR" && !hasEditAccess;

  const assigneeMap = new Map<
    string,
    { id: string; name: string; avatarInitials: string; role: string }
  >();
  for (const a of admins) {
    assigneeMap.set(a.id, a);
  }
  for (const m of project.members) {
    assigneeMap.set(m.user.id, m.user);
  }
  const assignees = Array.from(assigneeMap.values());

  return (
    <AppShell user={session}>
      <ProjectHeader
        project={project}
        userRole={session.role}
        readOnlyBadge={isMaskedReadOnly}
      />
      <KanbanBoardClient
        projectId={project.id}
        initialTasks={serializedTasks}
        assignees={assignees}
        canEdit={hasEditAccess}
      />
    </AppShell>
  );
}
