import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ensureMasterDefaults } from "@/lib/master-defaults";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const group = searchParams.get("group") as
    | "PROJECT_CATEGORY"
    | "DOC_CATEGORY"
    | null;

  if (group === "PROJECT_CATEGORY" || group === "DOC_CATEGORY") {
    await ensureMasterDefaults(group);
    const items = await prisma.masterOption.findMany({
      where: { group },
      orderBy: [{ orderIdx: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json(items);
  }

  await ensureMasterDefaults("PROJECT_CATEGORY");
  await ensureMasterDefaults("DOC_CATEGORY");
  const all = await prisma.masterOption.findMany({
    orderBy: [{ group: "asc" }, { orderIdx: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(all);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const group = String(body.group || "");
  const label = String(body.label || "").trim();
  const rawValue = String(body.value || label).trim();
  const value = rawValue
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/(^_|_$)/g, "");

  if (!group || !label || !value) {
    return NextResponse.json(
      { error: "Group and label are required" },
      { status: 400 }
    );
  }

  const created = await prisma.masterOption.create({
    data: {
      group,
      label,
      value,
      orderIdx: Number(body.orderIdx) || 99,
    },
  });

  return NextResponse.json(created, { status: 201 });
}
