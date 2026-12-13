import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.role === "CLIENT" && session.clientId) {
    const clients = await prisma.client.findMany({
      where: { id: session.clientId },
      include: { _count: { select: { projects: true } } },
    });
    return NextResponse.json(clients);
  }

  const clients = await prisma.client.findMany({
    include: { _count: { select: { projects: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(clients);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const client = await prisma.client.create({
    data: {
      name: body.name || body.companyName,
      companyName: body.companyName,
      picName: body.picName,
      whatsapp: body.whatsapp || "",
      email: body.email,
      billingAddress: body.billingAddress || "",
      notes: body.notes || null,
    },
  });
  return NextResponse.json(client, { status: 201 });
}
