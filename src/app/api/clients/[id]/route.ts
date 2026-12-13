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
  const client = await prisma.client.update({
    where: { id },
    data: {
      name: body.name ?? body.companyName,
      companyName: body.companyName,
      picName: body.picName,
      whatsapp: body.whatsapp,
      email: body.email,
      billingAddress: body.billingAddress,
      notes: body.notes,
    },
  });
  return NextResponse.json(client);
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
  await prisma.client.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
