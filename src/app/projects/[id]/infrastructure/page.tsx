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
      projectInfras: {
        include: { infrastructure: true },
      },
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

  const linkedInfraMap = new Map<string, (typeof project.infrastructures)[number]>();
  for (const inf of project.infrastructures) {
    linkedInfraMap.set(inf.id, inf);
  }
  for (const pi of project.projectInfras) {
    linkedInfraMap.set(pi.infrastructure.id, pi.infrastructure);
  }
  const combinedInfras = Array.from(linkedInfraMap.values());

  const allMasterCandidates = isSuperAdmin
    ? await prisma.infrastructure.findMany({
        select: {
          id: true,
          projectId: true,
          type: true,
          provider: true,
          nameOrIp: true,
          project: { select: { name: true } },
          projects: { include: { project: { select: { name: true } } } },
        },
        orderBy: { nameOrIp: "asc" },
      })
    : [];
  const masterNodes = allMasterCandidates.filter((m) => !linkedInfraMap.has(m.id));

  const infras: InfraItem[] = combinedInfras.map((inf) => ({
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
        masterNodes={masterNodes.map((m) => {
          const names = new Set<string>();
          if (m.project?.name) names.add(m.project.name);
          for (const pi of m.projects) names.add(pi.project.name);
          return {
            id: m.id,
            type: m.type,
            provider: m.provider,
            nameOrIp: m.nameOrIp,
            currentProjectName:
              names.size > 0 ? Array.from(names).join(", ") : null,
          };
        })}
        environment={envMasked}
        isSuperAdmin={isSuperAdmin}
      />
    </AppShell>
  );
}
