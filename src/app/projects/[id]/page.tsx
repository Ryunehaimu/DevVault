import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canEditProject, getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { ProjectHeader } from "@/components/ProjectHeader";
import { calcProjectProgress, formatDate } from "@/lib/format";
import { getMasterOptions } from "@/lib/master-defaults";
import { ProjectOverviewActions } from "@/components/ProjectOverviewActions";
import { ProjectNotesCard } from "@/components/ProjectNotesCard";
import { RepoBranchStatus } from "@/components/RepoBranchStatus";


export default async function ProjectOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      tasks: true,
      infrastructures: true,
      projectInfras: true,
      documents: true,
      invoices: true,
    },
  });

  if (!project) notFound();
  if (session.role === "CLIENT" && project.clientId !== session.clientId) {
    redirect("/");
  }

  const hasEditAccess = await canEditProject(session, project.id);
  const isMaskedReadOnly = session.role === "COLLABORATOR" && !hasEditAccess;
  const projectCategories = await getMasterOptions("PROJECT_CATEGORY");
  const stack = Array.isArray(project.techStackJson)
    ? (project.techStackJson as string[])
    : [];
  const versions =
    project.techVersionsJson && typeof project.techVersionsJson === "object"
      ? (project.techVersionsJson as Record<string, string>)
      : {};
  const progress = calcProjectProgress(project.tasks);

  return (
    <AppShell user={session}>
      <ProjectHeader
        project={project}
        userRole={session.role}
        readOnlyBadge={isMaskedReadOnly}
      />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 cols: Project Details & Links */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Project Overview
              </h2>
              <ProjectOverviewActions
                project={{
                  id: project.id,
                  name: project.name,
                  description: project.description,
                  category: project.category,
                  status: project.status,
                  techStack: stack,
                  prodUrl: project.prodUrl,
                  stagingUrl: project.stagingUrl,
                  repoUrl: project.repoUrl,
                  figmaUrl: project.figmaUrl,
                  deadline: project.deadline
                    ? project.deadline.toISOString()
                    : null,
                }}
                categories={projectCategories.map((c) => ({
                  value: c.value,
                  label: c.label,
                }))}
                canEdit={hasEditAccess}
                canDelete={session.role === "SUPER_ADMIN"}
              />
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {project.description}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-outline-variant">
              <div>
                <span className="text-[11px] font-medium text-on-surface-variant block">
                  Category
                </span>
                <span className="text-sm font-medium text-on-surface">
                  {project.category.replace(/_/g, " ")}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-on-surface-variant block">
                  Kick-off Date
                </span>
                <span className="font-mono text-xs text-on-surface">
                  {formatDate(project.startDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-on-surface-variant block">
                  Target Deadline
                </span>
                <span className="font-mono text-xs text-on-surface">
                  {formatDate(project.deadline)}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-on-surface-variant block">
                  Handover Date
                </span>
                <span className="font-mono text-xs text-on-surface">
                  {formatDate(project.handoverDate)}
                </span>
              </div>
            </div>
          </article>

          <ProjectNotesCard
            projectId={project.id}
            initialNotes={project.notes}
            canEdit={hasEditAccess}
          />

          <RepoBranchStatus projectId={project.id} repoUrl={project.repoUrl} />

          <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Tech Stack &amp; Runtime Versions
              </h2>
              <Link
                href={`/projects/${project.id}/board`}
                className="text-xs font-medium text-on-primary-container hover:underline"
              >
                Open Kanban Board ({progress}% Done)
              </Link>
            </div>

            <div className="flex flex-wrap gap-2">
              {stack.map((tech) => (
                <span
                  key={tech}
                  className="font-mono text-xs px-2.5 py-1 rounded-sm bg-primary-container text-on-primary-container"
                >
                  {tech}
                </span>
              ))}
            </div>

            {Object.keys(versions).length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-outline-variant">
                {Object.entries(versions).map(([k, v]) => (
                  <div
                    key={k}
                    className="p-2.5 rounded bg-surface-container-low border border-outline-variant"
                  >
                    <span className="text-[11px] uppercase text-on-surface-variant block">
                      {k}
                    </span>
                    <span className="font-mono text-xs text-on-surface">{v}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-outline-variant">
              {project.stagingUrl && (
                <a
                  href={project.stagingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between hover:border-electric-indigo"
                >
                  <div>
                    <span className="text-[11px] text-on-surface-variant block">
                      Staging URL
                    </span>
                    <span className="font-mono text-xs text-on-surface">
                      {project.stagingUrl}
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: "16px" }}>
                    open_in_new
                  </span>
                </a>
              )}
              {project.figmaUrl && (
                <a
                  href={project.figmaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between hover:border-electric-indigo"
                >
                  <div>
                    <span className="text-[11px] text-on-surface-variant block">
                      Figma Design
                    </span>
                    <span className="font-mono text-xs text-on-surface">
                      Open Design File
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: "16px" }}>
                    design_services
                  </span>
                </a>
              )}
            </div>
          </article>
        </div>

        {/* Right 4 cols: Client Info & Quick Counts */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-3">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Client Profile
            </h2>
            <div className="flex flex-col gap-1.5 text-sm">
              <span className="font-semibold text-on-surface">
                {project.client.companyName}
              </span>
              <span className="text-on-surface-variant">
                PIC: {isMaskedReadOnly ? "••••••••" : project.client.picName}
              </span>
              <span className="font-mono text-xs text-on-surface-variant">
                {isMaskedReadOnly ? "••••••@••••••" : project.client.email}
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-on-emerald-container">
                  {isMaskedReadOnly ? "+62 •••-••••-••••" : project.client.whatsapp}
                </span>
                {!isMaskedReadOnly && project.client.whatsapp && (
                  <a
                    href={`https://wa.me/${project.client.whatsapp
                      .replace(/\D/g, "")
                      .replace(/^0/, "62")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-container/60 border border-emerald-accent/30 text-[11px] font-medium text-on-emerald-container hover:bg-emerald-container"
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: "13px" }}
                    >
                      chat
                    </span>
                    <span>Chat WA</span>
                  </a>
                )}
              </div>
            </div>
            {project.client.billingAddress && (
              <p className="text-xs text-on-surface-variant pt-2 border-t border-outline-variant">
                {isMaskedReadOnly
                  ? "Billing address masked (Read-Only)"
                  : project.client.billingAddress}
              </p>
            )}
          </article>

          <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-3">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Vault Summary
            </h2>
            <div className="flex flex-col gap-2 text-sm">
              <Link
                href={`/projects/${project.id}/board`}
                className="flex items-center justify-between p-2.5 rounded bg-surface-container-low border border-outline-variant hover:border-electric-indigo"
              >
                <span className="text-on-surface-variant">Kanban Tasks</span>
                <span className="font-mono text-xs text-on-surface">
                  {project.tasks.length} ({progress}%)
                </span>
              </Link>
              <Link
                href={`/projects/${project.id}/infrastructure`}
                className="flex items-center justify-between p-2.5 rounded bg-surface-container-low border border-outline-variant hover:border-electric-indigo"
              >
                <span className="text-on-surface-variant">Domains &amp; Servers</span>
                <span className="font-mono text-xs text-on-surface">
                  {new Set([
                    ...project.infrastructures.map((i) => i.id),
                    ...project.projectInfras.map((pi) => pi.infrastructureId),
                  ]).size}{" "}
                  Nodes
                </span>
              </Link>
              <Link
                href={`/projects/${project.id}/docs`}
                className="flex items-center justify-between p-2.5 rounded bg-surface-container-low border border-outline-variant hover:border-electric-indigo"
              >
                <span className="text-on-surface-variant">Knowledge Base</span>
                <span className="font-mono text-xs text-on-surface">
                  {project.documents.length} Pages
                </span>
              </Link>
              {session.role !== "COLLABORATOR" && (
                <Link
                  href={`/projects/${project.id}/legal`}
                  className="flex items-center justify-between p-2.5 rounded bg-surface-container-low border border-outline-variant hover:border-electric-indigo"
                >
                  <span className="text-on-surface-variant">Invoices</span>
                  <span className="font-mono text-xs text-on-surface">
                    {project.invoices.length} Records
                  </span>
                </Link>
              )}
            </div>
          </article>
        </div>
      </section>
    </AppShell>
  );
}
