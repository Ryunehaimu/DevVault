import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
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
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const email = String(body.email || "").trim();
  const name = String(body.name || email).trim();
  const password = String(body.password || "");
  const role = body.role || "COLLABORATOR";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Username/Email and password are required" },
      { status: 400 }
    );
  }

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json(
      { error: "Username/Email already exists" },
      { status: 409 }
    );
  }

  const initials = name
    .split(/\s+/)
    .map((w: string) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "US";

  const passwordHash = await bcrypt.hash(password, 10);

  const projectIds: string[] =
    role === "COLLABORATOR" && Array.isArray(body.projectIds)
      ? body.projectIds
      : [];

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      avatarInitials: initials,
      canAccessVault: role === "COLLABORATOR" ? Boolean(body.canAccessVault) : role === "SUPER_ADMIN",
      clientId: role === "CLIENT" && body.clientId ? body.clientId : null,
      ...(projectIds.length > 0
        ? {
            projectMembers: {
              create: projectIds.map((pid) => ({ projectId: pid })),
            },
          }
        : {}),
    },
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

  return NextResponse.json(user, { status: 201 });
}
