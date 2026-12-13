import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (body.projectId !== undefined) data.projectId = body.projectId || null;
  if (body.type !== undefined) data.type = body.type;
  if (body.provider !== undefined) data.provider = body.provider;
  if (body.nameOrIp !== undefined) data.nameOrIp = body.nameOrIp;
  if (body.specs !== undefined) data.specs = body.specs;
  if (body.ownership !== undefined) data.ownership = body.ownership;
  if (body.autoRenew !== undefined) data.autoRenew = Boolean(body.autoRenew);
  if (body.expiredAt !== undefined) data.expiredAt = new Date(body.expiredAt);
  if (body.panelUrl !== undefined) data.panelUrl = body.panelUrl;
  if (body.username !== undefined) data.username = body.username;
  if (body.secret) data.encryptedSecret = encryptSecret(body.secret);

  const updated = await prisma.infrastructure.update({
    where: { id },
    data,
  });
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  await prisma.infrastructure.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
