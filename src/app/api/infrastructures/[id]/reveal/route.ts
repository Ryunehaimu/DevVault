import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessProjectVault, getSession } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const infra = await prisma.infrastructure.findUnique({
    where: { id },
    include: { projects: { select: { projectId: true } } },
  });
  if (!infra) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const linkedProjectIds = [
    ...(infra.projectId ? [infra.projectId] : []),
    ...infra.projects.map((p) => p.projectId),
  ];
  let allowed = session.role === "SUPER_ADMIN";
  if (!allowed) {
    for (const pid of linkedProjectIds) {
      if (await canAccessProjectVault(session, pid)) {
        allowed = true;
        break;
      }
    }
  }
  if (!allowed) {
    return NextResponse.json(
      { error: "Vault access required to reveal infrastructure secrets" },
      { status: 403 }
    );
  }

  const secret = infra.encryptedSecret ? decryptSecret(infra.encryptedSecret) : "";

  await logAudit({
    userId: session.id,
    userName: session.name,
    action: body.action === "COPY" ? "COPY_SECRET" : "REVEAL_SECRET",
    targetType: "INFRASTRUCTURE",
    targetId: infra.id,
    targetLabel: `${infra.provider} (${infra.nameOrIp})`,
  });

  return NextResponse.json({ secret });
}
