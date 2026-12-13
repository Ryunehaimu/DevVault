import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessProjectVault, getSession } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const env = await prisma.environment.findUnique({
    where: { id },
    include: { project: { select: { name: true } } },
  });
  if (!env) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!(await canAccessProjectVault(session, env.projectId))) {
    return NextResponse.json(
      { error: "Vault access required to reveal .env secrets" },
      { status: 403 }
    );
  }

  const envContent = decryptSecret(env.encryptedEnvContent);
  const dbPass = env.encryptedDbPass ? decryptSecret(env.encryptedDbPass) : "";
  const adminAppPass = env.encryptedAdminAppPass
    ? decryptSecret(env.encryptedAdminAppPass)
    : "";
  let thirdPartyKeys: Array<{
    name: string;
    category: string;
    keyPreview: string;
    secretKey: string;
    status: string;
  }> = [];
  if (env.encryptedThirdParty) {
    try {
      thirdPartyKeys = JSON.parse(decryptSecret(env.encryptedThirdParty));
    } catch {
      thirdPartyKeys = [];
    }
  }

  await logAudit({
    userId: session.id,
    userName: session.name,
    action: body.action || "REVEAL_ENV",
    targetType: "ENVIRONMENT",
    targetId: env.id,
    targetLabel: `${env.project.name} (${env.envType})`,
  });

  return NextResponse.json({
    envContent,
    dbPass,
    adminAppPass,
    thirdPartyKeys,
  });
}
