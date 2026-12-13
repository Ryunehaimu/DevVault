import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canAccessProjectVault, canEditProject, getSession } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { daysUntil } from "@/lib/format";
import { AppShell } from "@/components/AppShell";
import { ProjectHeader } from "@/components/ProjectHeader";
import {
  InfraVaultClient,
  type EnvMaskedItem,
  type InfraItem,
} from "@/components/InfraVaultClient";


const SECRET_KEYS_PATTERN = /(KEY|SECRET|PASS|TOKEN|AUTH)/i;

export default async function ProjectInfrastructurePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      infrastructures: { orderBy: { type: "asc" } },
      environments: { take: 1 },
    },
  });

  if (!project) notFound();
  if (session.role === "CLIENT" && project.clientId !== session.clientId) {
    redirect("/");
  }

  const hasEditAccess = await canEditProject(session, project.id);
  const hasVaultAccess = await canAccessProjectVault(session, project.id);
  const isSuperAdmin = hasVaultAccess;
  const isMaskedReadOnly = session.role === "COLLABORATOR" && !hasEditAccess;

  const allMasterCandidates = isSuperAdmin
    ? await prisma.infrastructure.findMany({
        select: {
          id: true,
          projectId: true,
          type: true,
          provider: true,
          nameOrIp: true,
          project: { select: { name: true } },
        },
        orderBy: { nameOrIp: "asc" },
      })
    : [];
  const masterNodes = allMasterCandidates.filter((m) => m.projectId !== id);

  const infras: InfraItem[] = project.infrastructures.map((inf) => ({
    id: inf.id,
    type: inf.type,
    provider: isMaskedReadOnly ? "••••••••" : inf.provider,
    nameOrIp: isMaskedReadOnly ? "••••••••••••" : inf.nameOrIp,
    specs: isMaskedReadOnly ? "Masked (Read-Only)" : inf.specs,
    ownership: inf.ownership,
    autoRenew: inf.autoRenew,
    registeredAt: inf.registeredAt.toISOString(),
    expiredAt: inf.expiredAt.toISOString(),
    panelUrl: isSuperAdmin ? inf.panelUrl : null,
    username: isSuperAdmin ? inf.username : null,
    daysLeft: daysUntil(inf.expiredAt),
  }));

  let envMasked: EnvMaskedItem | null = null;
  if (isSuperAdmin && project.environments[0]) {
    const env = project.environments[0];
    const plainEnv = decryptSecret(env.encryptedEnvContent);
    const maskedLines = plainEnv
      .split("\n")
      .filter((l) => l.includes("="))
      .map((line) => {
        const idx = line.indexOf("=");
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        const isSecret = SECRET_KEYS_PATTERN.test(key);
        return {
          key,
          value: isSecret ? "••••••••••••••••••••" : val,
          isSecret,
        };
      });

    let thirdPartyPreviews: EnvMaskedItem["thirdPartyPreviews"] = [];
    if (env.encryptedThirdParty) {
      try {
        const parsed = JSON.parse(decryptSecret(env.encryptedThirdParty));
        if (Array.isArray(parsed)) {
          thirdPartyPreviews = parsed.map((tp) => ({
            name: tp.name,
            category: tp.category,
            keyPreview: tp.keyPreview,
            status: tp.status,
          }));
        }
      } catch {
        thirdPartyPreviews = [];
      }
    }

    envMasked = {
      id: env.id,
      envType: env.envType,
      maskedLines,
      dbHost: env.dbHost,
      dbPort: env.dbPort,
      dbName: env.dbName,
      dbUser: env.dbUser,
      dbAdminUrl: env.dbAdminUrl,
      adminAppEmail: env.adminAppEmail,
      thirdPartyPreviews,
    };
  }

  return (
    <AppShell user={session}>
      <ProjectHeader
        project={project}
        userRole={session.role}
        readOnlyBadge={isMaskedReadOnly}
      />
      <InfraVaultClient
        projectId={project.id}
        infrastructures={infras}
        masterNodes={masterNodes.map((m) => ({
          id: m.id,
          type: m.type,
          provider: m.provider,
          nameOrIp: m.nameOrIp,
          currentProjectName: m.project?.name || null,
        }))}
        environment={envMasked}
        isSuperAdmin={isSuperAdmin}
      />
    </AppShell>
  );
}
