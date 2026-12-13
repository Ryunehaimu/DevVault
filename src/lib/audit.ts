import { prisma } from "./prisma";

export async function logAudit(params: {
  userId?: string | null;
  userName: string;
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        userName: params.userName,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        targetLabel: params.targetLabel,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
