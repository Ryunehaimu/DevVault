import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { SettingsClient } from "@/components/SettingsClient";
import { formatDate } from "@/lib/format";


export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const auditLogs =
    session.role === "SUPER_ADMIN"
      ? await prisma.auditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 25,
        })
      : [];

  return (
    <AppShell user={session}>
      <div>
        <h1 className="font-headline text-2xl font-semibold text-on-surface">
          Settings &amp; Security Audit
        </h1>
        <p className="text-[13px] text-on-surface-variant mt-1">
          Role access control, AES-256-GCM vault status, and sensitive secret reveal audit trail.
        </p>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4">
          <h2 className="font-headline text-lg font-semibold text-on-surface">
            Session &amp; Role Switcher
          </h2>
          <SettingsClient currentEmail={session.email} currentRole={session.role} />
        </article>

        <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-3">
          <h2 className="font-headline text-lg font-semibold text-on-surface">
            Vault Encryption Status
          </h2>
          <div className="flex items-center justify-between p-3 rounded bg-surface-container-low border border-outline-variant">
            <span className="text-sm text-on-surface">Cipher Algorithm</span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-container text-on-emerald-container">
              AES-256-GCM Active
            </span>
          </div>
          <div className="flex items-center justify-between p-3 rounded bg-surface-container-low border border-outline-variant">
            <span className="text-sm text-on-surface">Two-Factor Auth (2FA)</span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-primary-container text-on-primary-container">
              {session.twoFactorEnabled ? "Enabled" : "Ready (TOTP)"}
            </span>
          </div>
        </article>
      </section>

      {session.role === "SUPER_ADMIN" && (
        <section className="flex flex-col gap-2">
          <h2 className="font-headline text-lg font-semibold text-on-surface">
            Audit Log (Recent Secret Reveals &amp; Exports)
          </h2>
          <div className="w-full overflow-x-auto bg-surface-container border border-outline-variant rounded-md">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Timestamp
                  </th>
                  <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    User
                  </th>
                  <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Action
                  </th>
                  <th className="px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Target
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-3 font-mono text-xs text-on-surface-variant tabular-nums">
                      {formatDate(log.createdAt)}{" "}
                      {log.createdAt.toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-5 py-3 text-sm text-on-surface">
                      {log.userName}
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs font-mono text-on-surface-variant">
                      {log.targetLabel}
                    </td>
                  </tr>
                ))}
                {auditLogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-6 text-center text-sm text-on-surface-variant"
                    >
                      No audit events recorded yet. Reveal a password or copy .env to test.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AppShell>
  );
}
