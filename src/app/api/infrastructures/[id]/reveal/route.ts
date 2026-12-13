import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Only Super Admin can reveal infrastructure secrets" },
      { status: 403 }
    );
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const infra = await prisma.infrastructure.findUnique({ where: { id } });
  if (!infra) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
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
