import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { formatDate, formatIDR } from "@/lib/format";


export default async function InvoicesGlobalPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "COLLABORATOR") redirect("/");

  const clientScope =
    session.role === "CLIENT" && session.clientId
      ? { clientId: session.clientId }
      : {};

  const invoices = await prisma.invoice.findMany({
    where: { project: clientScope },
    include: {
      project: { include: { client: { select: { companyName: true } } } },
    },
    orderBy: { dueDate: "asc" },
  });

  return (
    <AppShell user={session}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            Invoices &amp; Legal
          </h1>
          <p className="text-[13px] text-on-surface-variant mt-1">
            Payment milestones, overdue alerts, and printable client invoices.
          </p>
        </div>
        <span className="font-mono text-xs text-on-surface-variant">
          {invoices.length} Invoices
        </span>
      </div>

      <div className="w-full overflow-x-auto bg-surface-container border border-outline-variant rounded-md">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low">
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Invoice ID
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Project &amp; Client
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Term
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant text-right">
                Amount
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Due Date
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Status
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant text-right">
                Manage
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {invoices.map((inv) => {
              const badgeClass =
                inv.status === "PAID"
                  ? "bg-emerald-container text-on-emerald-container border-emerald-accent/30"
                  : inv.status === "OVERDUE"
                  ? "bg-rose-container text-on-rose-container border-rose-accent/30"
                  : "bg-amber-container text-on-amber-container border-amber-accent/30";
              return (
                <tr key={inv.id} className="hover:bg-surface-container-high/40">
                  <td className="px-5 py-4 font-mono text-xs text-on-surface">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-5 py-4">
                    <div className="text-sm text-on-surface">{inv.project.name}</div>
                    <div className="text-xs text-on-surface-variant">
                      {inv.project.client.companyName}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-[13px] text-on-surface-variant">
                    {inv.termLabel}
                  </td>
                  <td className="px-5 py-4 text-sm text-on-surface tabular-nums text-right">
                    {formatIDR(inv.amount)}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-on-surface-variant tabular-nums">
                    {formatDate(inv.dueDate)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-sm border text-[11px] font-medium ${badgeClass}`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/projects/${inv.projectId}/legal`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-highest"
                    >
                      Open Legal &amp; PDF
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
