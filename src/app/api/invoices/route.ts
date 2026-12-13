import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();

  const count = await prisma.invoice.count();
  const autoNum = `INV-${new Date().getFullYear()}-${String(count + 40).padStart(3, "0")}`;

  const invoice = await prisma.invoice.create({
    data: {
      projectId: body.projectId,
      invoiceNumber: body.invoiceNumber || autoNum,
      termLabel: body.termLabel || "Termin",
      amount: Number(body.amount) || 0,
      status: body.status || "UNPAID",
      dueDate: new Date(body.dueDate || Date.now() + 14 * 86400000),
      notes: body.notes || null,
    },
  });
  return NextResponse.json(invoice, { status: 201 });
}
