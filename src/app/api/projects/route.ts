import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const where =
    session.role === "CLIENT" && session.clientId
      ? { clientId: session.clientId }
      : {};

  const projects = await prisma.project.findMany({
    where,
    include: {
      client: true,
      tasks: { select: { id: true, status: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(projects);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role === "CLIENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const baseSlug = (body.name || "project")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

  const techStack = Array.isArray(body.techStack)
    ? body.techStack
    : typeof body.techStack === "string"
    ? body.techStack
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean)
    : ["Next.js"];

  const project = await prisma.project.create({
    data: {
      clientId: body.clientId,
      name: body.name,
      slug,
      description: body.description || "",
      notes: body.notes || null,
      category: body.category || "CUSTOM_WEB_APP",
      status: body.status || "ON_PROGRESS",
      techStackJson: techStack,
      techVersionsJson: body.techVersionsJson || null,
      repoUrl: body.repoUrl || null,
      prodUrl: body.prodUrl || null,
      stagingUrl: body.stagingUrl || null,
      figmaUrl: body.figmaUrl || null,
      startDate: body.startDate ? new Date(body.startDate) : new Date(),
      deadline: body.deadline ? new Date(body.deadline) : null,
    },
    include: { client: true },
  });

  return NextResponse.json(project, { status: 201 });
}
