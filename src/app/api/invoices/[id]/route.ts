import { NextResponse } from "next/server";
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
  if (body.status !== undefined) {
    data.status = body.status;
    if (body.status === "PAID") {
      data.paidAt = new Date();
    }
  }
  if (body.proofFilePath !== undefined) data.proofFilePath = body.proofFilePath;
  if (body.termLabel !== undefined) data.termLabel = body.termLabel;
  if (body.amount !== undefined) data.amount = Number(body.amount);

  const invoice = await prisma.invoice.update({
    where: { id },
    data,
  });
  return NextResponse.json(invoice);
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
  await prisma.invoice.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
