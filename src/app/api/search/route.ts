import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();

  const clientScope =
    session.role === "CLIENT" && session.clientId
      ? { clientId: session.clientId }
      : {};

  const [projects, clients, infrastructures, invoices] = await Promise.all([
    prisma.project.findMany({
      where: {
        ...clientScope,
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { description: { contains: q } },
                { client: { companyName: { contains: q } } },
              ],
            }
          : {}),
      },
      include: { client: { select: { companyName: true } } },
      take: 6,
      orderBy: { updatedAt: "desc" },
    }),
    session.role === "CLIENT"
      ? Promise.resolve([])
      : prisma.client.findMany({
          where: q
            ? {
                OR: [
                  { name: { contains: q } },
                  { companyName: { contains: q } },
                  { picName: { contains: q } },
                ],
              }
            : {},
          take: 4,
          orderBy: { updatedAt: "desc" },
        }),
    prisma.infrastructure.findMany({
      where: {
        ...(session.role === "CLIENT" && session.clientId
          ? { project: { clientId: session.clientId } }
          : {}),
        ...(q
          ? {
              OR: [
                { nameOrIp: { contains: q } },
                { provider: { contains: q } },
              ],
            }
          : {}),
      },
      include: { project: { select: { id: true, name: true } } },
      take: 5,
      orderBy: { expiredAt: "asc" },
    }),
    session.role === "COLLABORATOR"
      ? Promise.resolve([])
      : prisma.invoice.findMany({
          where: {
            project: clientScope,
            ...(q
              ? {
                  OR: [
                    { invoiceNumber: { contains: q } },
                    { termLabel: { contains: q } },
                    { project: { name: { contains: q } } },
                  ],
                }
              : {}),
          },
          include: { project: { select: { id: true, name: true } } },
          take: 5,
          orderBy: { dueDate: "asc" },
        }),
  ]);

  return NextResponse.json({
    projects,
    clients,
    infrastructures,
    invoices,
  });
}
