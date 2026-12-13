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
  const infra = await prisma.infrastructure.create({
    data: {
      projectId: body.projectId || null,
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
    },
  });
  return NextResponse.json(infra, { status: 201 });
}
