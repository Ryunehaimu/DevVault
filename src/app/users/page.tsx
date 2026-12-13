import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { UsersManager, type ManagedUser } from "@/components/UsersManager";

export default async function UsersPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "SUPER_ADMIN") redirect("/");

  const [users, clients, projects] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarInitials: true,
        canAccessVault: true,
        clientId: true,
        client: { select: { id: true, companyName: true } },
        projectMembers: { select: { projectId: true } },
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.client.findMany({
      select: { id: true, companyName: true },
      orderBy: { companyName: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedUsers: ManagedUser[] = users.map((u) => ({
    ...u,
    projectIds: u.projectMembers.map((pm) => pm.projectId),
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <AppShell user={session}>
      <UsersManager
        initialUsers={serializedUsers}
        clients={clients}
        projects={projects}
        currentUserId={session.id}
      />
    </AppShell>
  );
}
