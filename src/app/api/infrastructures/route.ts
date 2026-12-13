import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();

  const projectIds: string[] = Array.isArray(body.projectIds)
    ? body.projectIds.filter(Boolean)
    : body.projectId
    ? [body.projectId]
    : [];

  const infra = await prisma.infrastructure.create({
    data: {
      projectId: projectIds[0] || null,
      type: body.type,
      provider: body.provider,
      nameOrIp: body.nameOrIp,
      specs: body.specs || null,
      ownership: body.ownership || "AGENCY",
      autoRenew: Boolean(body.autoRenew),
      registeredAt: new Date(body.registeredAt || Date.now()),
      expiredAt: new Date(body.expiredAt || Date.now() + 365 * 86400000),
      panelUrl: body.panelUrl || null,
      username: body.username || null,
      encryptedSecret: body.secret ? encryptSecret(body.secret) : null,
      ...(projectIds.length > 0
        ? {
            projects: {
              create: projectIds.map((pid) => ({ projectId: pid })),
            },
          }
        : {}),
    },
  });
  return NextResponse.json(infra, { status: 201 });
}
