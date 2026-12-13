import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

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
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    data.name = name;
    data.avatarInitials =
      name
        .split(/\s+/)
        .map((w: string) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "US";
  }
  if (body.email !== undefined) data.email = String(body.email).trim();
  if (body.role !== undefined) {
    data.role = body.role;
    data.clientId =
      body.role === "CLIENT" && body.clientId ? body.clientId : null;
  } else if (body.clientId !== undefined) {
    data.clientId = body.clientId || null;
  }
  if (body.canAccessVault !== undefined) {
    data.canAccessVault = Boolean(body.canAccessVault);
  }
  if (body.password) {
    data.passwordHash = await bcrypt.hash(String(body.password), 10);
  }

  if (Array.isArray(body.projectIds)) {
    await prisma.projectMember.deleteMany({ where: { userId: id } });
    if (body.role === "COLLABORATOR" && body.projectIds.length > 0) {
      await prisma.projectMember.createMany({
        data: body.projectIds.map((pid: string) => ({
          userId: id,
          projectId: pid,
        })),
        skipDuplicates: true,
      });
    }
  }

  const updated = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarInitials: true,
      twoFactorEnabled: true,
      canAccessVault: true,
      clientId: true,
      client: { select: { id: true, companyName: true } },
      projectMembers: { select: { projectId: true } },
      createdAt: true,
    },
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
  if (id === session.id) {
    return NextResponse.json(
      { error: "Cannot delete the currently signed-in account" },
      { status: 400 }
    );
  }
  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
