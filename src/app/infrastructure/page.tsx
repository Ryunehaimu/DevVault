import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import {
  MasterInfraClient,
  type MasterInfraItem,
} from "@/components/MasterInfraClient";
import { daysUntil } from "@/lib/format";

export default async function InfrastructureGlobalPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const isSuperAdmin = session.role === "SUPER_ADMIN";

  const [infrastructures, projects] = await Promise.all([
    prisma.infrastructure.findMany({
      where:
        session.role === "CLIENT" && session.clientId
          ? { project: { clientId: session.clientId } }
          : {},
      include: { project: { select: { id: true, name: true } } },
      orderBy: { expiredAt: "asc" },
    }),
    isSuperAdmin
      ? prisma.project.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const serialized: MasterInfraItem[] = infrastructures.map((inf) => ({
    id: inf.id,
    projectId: inf.projectId,
    projectName: inf.project?.name || null,
    type: inf.type,
    provider: inf.provider,
    nameOrIp: inf.nameOrIp,
    specs: inf.specs,
    ownership: inf.ownership,
    autoRenew: inf.autoRenew,
    expiredAt: inf.expiredAt.toISOString(),
    panelUrl: isSuperAdmin ? inf.panelUrl : null,
    username: isSuperAdmin ? inf.username : null,
    daysLeft: daysUntil(inf.expiredAt),
  }));

  return (
    <AppShell user={session}>
      <MasterInfraClient
        infrastructures={serialized}
        projects={projects}
        isSuperAdmin={isSuperAdmin}
      />
    </AppShell>
  );
}
