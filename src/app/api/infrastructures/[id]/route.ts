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

  if (body.attachProjectId) {
    await prisma.projectInfrastructure.upsert({
      where: {
        projectId_infrastructureId: {
          projectId: body.attachProjectId,
          infrastructureId: id,
        },
      },
      create: {
        projectId: body.attachProjectId,
        infrastructureId: id,
      },
      update: {},
    });
    return NextResponse.json({ ok: true });
  }

  if (body.detachProjectId) {
    await prisma.projectInfrastructure.deleteMany({
      where: {
        projectId: body.detachProjectId,
        infrastructureId: id,
      },
    });
    const current = await prisma.infrastructure.findUnique({
      where: { id },
      select: { projectId: true },
    });
    if (current?.projectId === body.detachProjectId) {
      await prisma.infrastructure.update({
        where: { id },
        data: { projectId: null },
      });
    }
    return NextResponse.json({ ok: true });
  }

  const data: Record<string, unknown> = {};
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

  if (Array.isArray(body.projectIds)) {
    const pids: string[] = body.projectIds.filter(Boolean);
    data.projectId = pids[0] || null;
    await prisma.projectInfrastructure.deleteMany({
      where: { infrastructureId: id },
    });
    if (pids.length > 0) {
      await prisma.projectInfrastructure.createMany({
        data: pids.map((pid) => ({
          projectId: pid,
          infrastructureId: id,
        })),
        skipDuplicates: true,
      });
    }
  }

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
