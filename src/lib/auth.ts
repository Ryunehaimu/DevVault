import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { UserRole } from "@prisma/client";

export const SESSION_COOKIE_NAME = "devvault_session";
export const LOGOUT_COOKIE_NAME = "devvault_logged_out";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  clientId: string | null;
  twoFactorEnabled: boolean;
  canAccessVault: boolean;
}

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || "devvault_super_secret_session_signing_key_2026";
}

export function signToken(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyToken(token: string): { userId: string; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = verifyToken(token);
  if (!verified?.userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: verified.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarInitials: true,
      clientId: true,
      twoFactorEnabled: true,
      canAccessVault: true,
    },
  });
  return user;
}

export async function canAccessProjectVault(
  session: SessionUser,
  projectId: string
): Promise<boolean> {
  if (session.role === "SUPER_ADMIN") return true;
  if (session.role !== "COLLABORATOR" || !session.canAccessVault) return false;
  return canEditProject(session, projectId);
}

export async function canEditProject(
  session: SessionUser,
  projectId: string
): Promise<boolean> {
  if (session.role === "SUPER_ADMIN") return true;
  if (session.role === "CLIENT") return false;
  const member = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId: session.id,
      },
    },
    select: { id: true },
  });
  return Boolean(member);
}
