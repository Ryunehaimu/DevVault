import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { RenewInfraButton } from "@/components/RenewInfraButton";
import {
  calcProjectProgress,
  daysUntil,
  formatDate,
  formatIDR,
} from "@/lib/format";


export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const clientScope =
    session.role === "CLIENT" && session.clientId
      ? { clientId: session.clientId }
      : {};

  const [projects, infrastructures, invoices] = await Promise.all([
    prisma.project.findMany({
      where: clientScope,
      include: {
        client: true,
        tasks: { select: { id: true, status: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.infrastructure.findMany({
      where:
        session.role === "CLIENT" && session.clientId
          ? { project: { clientId: session.clientId } }
          : {},
      include: { project: { select: { id: true, name: true } } },
      orderBy: { expiredAt: "asc" },
    }),
    session.role === "COLLABORATOR"
      ? Promise.resolve([])
      : prisma.invoice.findMany({
          where: { project: clientScope },
          include: { project: { select: { id: true, name: true } } },
          orderBy: { dueDate: "asc" },
        }),
  ]);

  const activeProjects = projects.filter(
    (p) => p.status === "ON_PROGRESS" || p.status === "MAINTENANCE"
  );
  const completedCount = projects.filter(
    (p) => p.status === "COMPLETED"
  ).length;

  const expiringInfras = infrastructures.filter(
    (inf) => daysUntil(inf.expiredAt) <= 30
  );
  const autoBillingDisabledCount = infrastructures.filter(
    (inf) => !inf.autoRenew
  ).length;

  const unpaidInvoices = invoices.filter((inv) => inv.status !== "PAID");
  const unpaidTotal = unpaidInvoices.reduce((acc, inv) => acc + inv.amount, 0);
  const paidInvoices = invoices.filter((inv) => inv.status === "PAID");
  const paidTotal = paidInvoices.reduce((acc, inv) => acc + inv.amount, 0);

  return (
    <AppShell user={session}>
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            {session.role === "CLIENT" ? "Client Portal Overview" : "Agency Dashboard"}
          </h1>
          <p className="text-[13px] text-on-surface-variant mt-1">
            Real-time overview of active client builds, infrastructure renewals, and billing milestones.
          </p>
        </div>
        <span className="font-mono text-xs text-on-surface-variant tabular-nums">
          {formatDate(new Date())}
        </span>
      </div>

      {/* Top Row: 5 KPI Cards */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch"
      >
        <article className="h-full bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-on-surface-variant">
              Active Projects
            </h2>
            <span
              className="material-symbols-outlined text-electric-indigo"
              style={{ fontSize: "18px" }}
            >
              rocket_launch
            </span>
          </header>
          <div>
            <p className="font-display text-4xl font-bold text-on-surface tabular-nums">
              {activeProjects.length}
            </p>
            <p className="text-[13px] text-on-surface-variant mt-1">
              {projects.filter((p) => p.status === "ON_PROGRESS").length} currently in sprint
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-on-surface-variant">
              Expiring Hosting/Domains
            </h2>
            <span
              className="material-symbols-outlined text-amber-accent"
              style={{ fontSize: "18px" }}
            >
              warning
            </span>
          </header>
          <div>
            <p className="font-display text-4xl font-bold text-on-surface tabular-nums">
              {expiringInfras.length}
            </p>
            <p className="text-[13px] text-on-amber-container mt-1">
              Renewals due within 30 days
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-on-surface-variant">
              Unpaid Invoices
            </h2>
            <span
              className="material-symbols-outlined text-rose-accent"
              style={{ fontSize: "18px" }}
            >
              payments
            </span>
          </header>
          <div>
            <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
              {session.role === "COLLABORATOR" ? "Restricted" : formatIDR(unpaidTotal)}
            </p>
            <p className="text-[13px] text-on-surface-variant mt-1">
              {session.role === "COLLABORATOR"
                ? "Billing hidden for collaborators"
                : `Across ${unpaidInvoices.length} pending milestones`}
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-on-surface-variant">
              Total Pendapatan
            </h2>
            <span
              className="material-symbols-outlined text-emerald-accent"
              style={{ fontSize: "18px" }}
            >
              account_balance_wallet
            </span>
          </header>
          <div>
            <p className="font-headline text-2xl font-semibold text-on-emerald-container tabular-nums">
              {session.role === "COLLABORATOR" ? "Restricted" : formatIDR(paidTotal)}
            </p>
            <p className="text-[13px] text-on-surface-variant mt-1">
              {session.role === "COLLABORATOR"
                ? "Revenue hidden for collaborators"
                : `From ${paidInvoices.length} paid invoices`}
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-on-surface-variant">
              Completed Projects
            </h2>
            <span
              className="material-symbols-outlined text-emerald-accent"
              style={{ fontSize: "18px" }}
            >
              verified
            </span>
          </header>
          <div>
            <p className="font-display text-4xl font-bold text-on-surface tabular-nums">
              {completedCount}
            </p>
            <p className="text-[13px] text-on-surface-variant mt-1">
              100% on-time SLA handover
            </p>
          </div>
        </article>
      </section>

      {/* Middle 2-Column Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Card: Active Projects Progress */}
        <article className="lg:col-span-8 bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
            <div>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Active Projects Progress
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                Sprint velocity and delivery deadlines
              </p>
            </div>
            <Link
              href="/projects"
              className="text-[13px] font-medium text-on-primary-container hover:text-on-surface transition-colors"
            >
              View All Projects
            </Link>
          </header>

          <div className="flex flex-col divide-y divide-outline-variant">
            {activeProjects.slice(0, 5).map((project) => {
              const stack = Array.isArray(project.techStackJson)
                ? (project.techStackJson as string[])
                : [];
              const progress = calcProjectProgress(project.tasks);
              return (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col gap-2 hover:bg-surface-container-high/40 -mx-2 px-2 rounded transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-on-surface">
                        {project.name}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-sm bg-surface-container-highest text-on-surface">
                        {project.client.companyName}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                      Due {formatDate(project.deadline)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {stack.slice(0, 3).map((tech, idx) => (
                        <span
                          key={tech}
                          className={`font-mono text-xs px-2 py-0.5 rounded-sm ${
                            idx === 0
                              ? "bg-primary-container text-on-primary-container"
                              : "bg-surface-container-low border border-outline-variant text-on-surface-variant"
                          }`}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 w-48">
                      <div className="flex-1 h-2 rounded-full bg-surface-container-lowest overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            progress >= 85 ? "bg-emerald-accent" : "bg-electric-indigo"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-on-surface tabular-nums">
                        {progress}%
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
            {activeProjects.length === 0 && (
              <p className="text-sm text-on-surface-variant py-6 text-center">
                No active projects yet. Click &ldquo;+ New Project&rdquo; to add one.
              </p>
            )}
          </div>
        </article>

        {/* Right Card: Upcoming Domain & Hosting Renewals */}
        <article className="lg:col-span-4 bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
              <div>
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Upcoming Domain &amp; Hosting Renewals
                </h2>
                <p className="text-[13px] text-on-surface-variant">
                  Client infrastructure alerts
                </p>
              </div>
            </header>

            <div className="flex flex-col gap-2">
              {infrastructures.slice(0, 3).map((inf) => {
                const days = daysUntil(inf.expiredAt);
                const isUrgent = days <= 5;
                const isWarning = days > 5 && days <= 30;
                return (
                  <div
                    key={inf.id}
                    className="p-4 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <Link
                        href={
                          inf.project
                            ? `/projects/${inf.project.id}/infrastructure`
                            : "/infrastructure"
                        }
                        className="font-mono text-xs text-on-surface hover:text-electric-indigo truncate"
                      >
                        {inf.nameOrIp}
                      </Link>
                      <span className="text-[13px] text-on-surface-variant truncate">
                        {inf.provider}
                      </span>
                      <span
                        role="status"
                        className={`self-start inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[11px] font-medium tabular-nums ${
                          isUrgent
                            ? "bg-rose-container text-on-rose-container border-rose-accent/30"
                            : isWarning
                            ? "bg-amber-container text-on-amber-container border-amber-accent/30"
                            : "bg-emerald-container text-on-emerald-container border-emerald-accent/30"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isUrgent
                              ? "bg-rose-accent"
                              : isWarning
                              ? "bg-amber-accent"
                              : "bg-emerald-accent"
                          }`}
                        />
                        <span>{days > 0 ? `${days} days left` : "Expired"}</span>
                      </span>
                    </div>
                    {session.role === "SUPER_ADMIN" && (
                      <RenewInfraButton
                        id={inf.id}
                        currentExpiredAt={inf.expiredAt.toISOString()}
                        primary={isUrgent}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <footer className="pt-2 border-t border-outline-variant flex items-center justify-between">
            <span className="text-[11px] font-medium text-on-surface-variant">
              Auto-billing disabled on {autoBillingDisabledCount} nodes
            </span>
            <Link
              href="/infrastructure"
              className="text-[13px] font-medium text-on-primary-container hover:text-on-surface"
            >
              Manage All
            </Link>
          </footer>
        </article>
      </section>

      {/* Bottom Section: Recent Invoices & Payment Milestones */}
      {session.role !== "COLLABORATOR" && (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Recent Invoices &amp; Payment Milestones
            </h2>
            <Link
              href="/projects"
              className="text-[13px] font-medium text-on-primary-container hover:text-on-surface"
            >
              View Projects
            </Link>
          </div>

          <div className="w-full overflow-x-auto bg-surface-container border border-outline-variant rounded-md">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  <th className="px-6 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Invoice ID
                  </th>
                  <th className="px-6 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Project &amp; Client
                  </th>
                  <th className="px-6 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Milestone
                  </th>
                  <th className="px-6 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant text-right">
                    Amount
                  </th>
                  <th className="px-6 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Due Date
                  </th>
                  <th className="px-6 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {invoices.slice(0, 5).map((inv) => {
                  const statusStyle =
                    inv.status === "PAID"
                      ? "bg-emerald-container text-on-emerald-container border-emerald-accent/30"
                      : inv.status === "OVERDUE"
                      ? "bg-rose-container text-on-rose-container border-rose-accent/30"
                      : "bg-amber-container text-on-amber-container border-amber-accent/30";
                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-surface-container-high/40 transition-colors"
                    >
                      <td className="px-6 py-4 font-mono text-xs text-on-surface">
                        <Link
                          href={`/projects/${inv.project.id}/legal`}
                          className="hover:text-electric-indigo"
                        >
                          {inv.invoiceNumber}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-sm text-on-surface">
                        {inv.project.name}
                      </td>
                      <td className="px-6 py-4 text-[13px] text-on-surface-variant">
                        {inv.termLabel}
                      </td>
                      <td className="px-6 py-4 text-sm text-on-surface tabular-nums text-right">
                        {formatIDR(inv.amount)}
                      </td>
                      <td
                        className={`px-6 py-4 font-mono text-xs tabular-nums ${
                          inv.status === "OVERDUE"
                            ? "text-on-rose-container"
                            : "text-on-surface-variant"
                        }`}
                      >
                        {formatDate(inv.dueDate)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-sm border text-[11px] font-medium ${statusStyle}`}
                        >
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AppShell>
  );
}
