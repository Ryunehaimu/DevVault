import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessProjectVault, getSession } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  if (!(await canAccessProjectVault(session, body.projectId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (body.id) {
    const existing = await prisma.environment.findUnique({ where: { id: body.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const updated = await prisma.environment.update({
      where: { id: body.id },
      data: {
        encryptedEnvContent:
          body.envContent !== undefined
            ? encryptSecret(body.envContent)
            : existing.encryptedEnvContent,
        dbHost: body.dbHost ?? existing.dbHost,
        dbPort: body.dbPort ?? existing.dbPort,
        dbName: body.dbName ?? existing.dbName,
        dbUser: body.dbUser ?? existing.dbUser,
        dbAdminUrl: body.dbAdminUrl ?? existing.dbAdminUrl,
        encryptedDbPass: body.dbPass
          ? encryptSecret(body.dbPass)
          : existing.encryptedDbPass,
        adminAppEmail: body.adminAppEmail ?? existing.adminAppEmail,
        encryptedAdminAppPass: body.adminAppPass
          ? encryptSecret(body.adminAppPass)
          : existing.encryptedAdminAppPass,
        encryptedThirdParty: body.thirdPartyKeys
          ? encryptSecret(JSON.stringify(body.thirdPartyKeys))
          : existing.encryptedThirdParty,
      },
    });

    await logAudit({
      userId: session.id,
      userName: session.name,
      action: "UPDATE_ENV",
      targetType: "ENVIRONMENT",
      targetId: updated.id,
      targetLabel: `${updated.envType} .env`,
    });

    return NextResponse.json({ ok: true, id: updated.id });
  }

  const created = await prisma.environment.create({
    data: {
      projectId: body.projectId,
      envType: body.envType || "PRODUCTION",
      encryptedEnvContent: encryptSecret(body.envContent || ""),
      dbHost: body.dbHost || null,
      dbPort: body.dbPort || "3306",
      dbName: body.dbName || null,
      dbUser: body.dbUser || null,
      dbAdminUrl: body.dbAdminUrl || null,
      encryptedDbPass: body.dbPass ? encryptSecret(body.dbPass) : null,
      adminAppEmail: body.adminAppEmail || null,
      encryptedAdminAppPass: body.adminAppPass
        ? encryptSecret(body.adminAppPass)
        : null,
      encryptedThirdParty: body.thirdPartyKeys
        ? encryptSecret(JSON.stringify(body.thirdPartyKeys))
        : null,
    },
  });

  return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
}
