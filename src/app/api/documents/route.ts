import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role === "CLIENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const doc = await prisma.document.create({
    data: {
      projectId: body.projectId,
      category: body.category || "DEPLOYMENT",
      title: body.title,
      contentMarkdown: body.contentMarkdown || "",
      filePath: body.filePath || null,
      isClientVisible: Boolean(body.isClientVisible),
      metaJson: body.metaJson || null,
      updatedBy: session.name,
    },
  });
  return NextResponse.json(doc, { status: 201 });
}
