import { NextResponse } from "next/server";
import JSZip from "jszip";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Only Super Admin can export full project bundles" },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      infrastructures: true,
      environments: true,
      documents: true,
      invoices: true,
      tasks: true,
    },
  });

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const zip = new JSZip();
  zip.file(
    "README.md",
    `# ${project.name}\n\nClient: ${project.client.companyName} (${project.client.picName})\nStatus: ${project.status}\nCategory: ${project.category}\nProduction URL: ${project.prodUrl || "N/A"}\nRepository: ${project.repoUrl || "N/A"}\n\n## Description\n${project.description}\n`
  );

  const docsFolder = zip.folder("docs");
  for (const doc of project.documents) {
    const safeName = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    docsFolder?.file(`${doc.category.toLowerCase()}-${safeName}.md`, doc.contentMarkdown);
  }

  const envFolder = zip.folder("environments");
  for (const env of project.environments) {
    envFolder?.file(`${env.envType.toLowerCase()}.env`, decryptSecret(env.encryptedEnvContent));
  }

  zip.file(
    "infrastructure.json",
    JSON.stringify(
      project.infrastructures.map((inf) => ({
        type: inf.type,
        provider: inf.provider,
        nameOrIp: inf.nameOrIp,
        specs: inf.specs,
        ownership: inf.ownership,
        autoRenew: inf.autoRenew,
        registeredAt: inf.registeredAt,
        expiredAt: inf.expiredAt,
        panelUrl: inf.panelUrl,
        username: inf.username,
      })),
      null,
      2
    )
  );

  zip.file("invoices.json", JSON.stringify(project.invoices, null, 2));

  await logAudit({
    userId: session.id,
    userName: session.name,
    action: "EXPORT_BUNDLE",
    targetType: "PROJECT",
    targetId: project.id,
    targetLabel: `${project.name} (.zip bundle)`,
  });

  const buffer = await zip.generateAsync({ type: "nodebuffer" });
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${project.slug}-bundle.zip"`,
    },
  });
}
