"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const STATUS_BADGE: Record<
  string,
  { label: string; bg: string; text: string; dot: string; border: string }
> = {
  ON_PROGRESS: {
    label: "On Progress",
    bg: "bg-primary-container",
    text: "text-on-primary-container",
    dot: "bg-electric-indigo",
    border: "border-electric-indigo/30",
  },
  MAINTENANCE: {
    label: "In Production",
    bg: "bg-emerald-container",
    text: "text-on-emerald-container",
    dot: "bg-emerald-accent",
    border: "border-emerald-accent/30",
  },
  COMPLETED: {
    label: "Completed",
    bg: "bg-emerald-container",
    text: "text-on-emerald-container",
    dot: "bg-emerald-accent",
    border: "border-emerald-accent/30",
  },
  LEAD: {
    label: "Lead",
    bg: "bg-amber-container",
    text: "text-on-amber-container",
    dot: "bg-amber-accent",
    border: "border-amber-accent/30",
  },
  ON_HOLD: {
    label: "On Hold",
    bg: "bg-rose-container",
    text: "text-on-rose-container",
    dot: "bg-rose-accent",
    border: "border-rose-accent/30",
  },
};

export function ProjectHeader({
  project,
  userRole,
  readOnlyBadge = false,
}: {
  project: {
    id: string;
    name: string;
    status: string;
    prodUrl: string | null;
    repoUrl: string | null;
  };
  userRole: "SUPER_ADMIN" | "COLLABORATOR" | "CLIENT";
  readOnlyBadge?: boolean;
}) {
  const pathname = usePathname();
  const badge = STATUS_BADGE[project.status] || STATUS_BADGE.ON_PROGRESS;

  const tabs = [
    {
      href: `/projects/${project.id}`,
      label: "Overview",
      active: pathname === `/projects/${project.id}`,
      roles: ["SUPER_ADMIN", "COLLABORATOR", "CLIENT"],
    },
    {
      href: `/projects/${project.id}/board`,
      label: "Board",
      active: pathname === `/projects/${project.id}/board`,
      roles: ["SUPER_ADMIN", "COLLABORATOR", "CLIENT"],
    },
    {
      href: `/projects/${project.id}/infrastructure`,
      label: "Infrastructure & .env",
      active: pathname === `/projects/${project.id}/infrastructure`,
      roles: ["SUPER_ADMIN", "COLLABORATOR", "CLIENT"],
    },
    {
      href: `/projects/${project.id}/docs`,
      label: "Documentation",
      active: pathname === `/projects/${project.id}/docs`,
      roles: ["SUPER_ADMIN", "COLLABORATOR", "CLIENT"],
    },
    {
      href: `/projects/${project.id}/legal`,
      label: "Legal & Invoices",
      active: pathname === `/projects/${project.id}/legal`,
      roles: ["SUPER_ADMIN", "CLIENT"],
    },
  ].filter((t) => t.roles.includes(userRole));

  return (
    <section className="flex flex-col gap-4 border-b border-outline-variant no-print">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-[11px] font-medium text-on-surface-variant"
      >
        <Link href="/projects" className="hover:text-on-surface">
          Projects
        </Link>
        <span>/</span>
        <span className="text-on-surface">{project.name}</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            {project.name}
          </h1>
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-sm border text-[11px] font-medium ${badge.bg} ${badge.text} ${badge.border}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
            <span>{badge.label}</span>
          </span>
          {readOnlyBadge && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-sm border border-amber-accent/30 bg-amber-container text-on-amber-container text-[11px] font-medium">
              <span
                className="material-symbols-outlined"
                style={{ fontSize: "13px" }}
              >
                visibility
              </span>
              <span>Read-Only (Masked)</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {project.prodUrl && (
            <a
              href={
                project.prodUrl.startsWith("http")
                  ? project.prodUrl
                  : `https://${project.prodUrl}`
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface-container border border-outline-variant text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span
                className="material-symbols-outlined text-electric-indigo"
                style={{ fontSize: "16px" }}
              >
                open_in_new
              </span>
              <span className="font-mono text-xs">
                {project.prodUrl.replace(/^https?:\/\//, "")}
              </span>
            </a>
          )}
          {project.repoUrl && (
            <a
              href={
                project.repoUrl.startsWith("http")
                  ? project.repoUrl
                  : `https://github.com/${project.repoUrl}`
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface-container border border-outline-variant text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span
                className="material-symbols-outlined text-on-surface-variant"
                style={{ fontSize: "16px" }}
              >
                code
              </span>
              <span className="font-mono text-xs">
                {project.repoUrl.replace(/^https?:\/\/(github\.com\/)?/, "")}
              </span>
            </a>
          )}
          {userRole === "SUPER_ADMIN" && (
            <a
              href={`/api/projects/${project.id}/export`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:bg-surface-container-highest transition-colors text-xs font-medium"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: "16px" }}
              >
                archive
              </span>
              <span>Export Bundle (.zip)</span>
            </a>
          )}
        </div>
      </div>

      <div role="tablist" aria-label="Project sections" className="flex flex-wrap items-center gap-6">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            role="tab"
            aria-selected={tab.active}
            className={`pb-2.5 border-b-2 text-[13px] font-medium transition-colors ${
              tab.active
                ? "border-electric-indigo text-on-surface"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
