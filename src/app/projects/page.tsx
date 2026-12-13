import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { calcProjectProgress, formatDate } from "@/lib/format";


export default async function ProjectsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const where =
    session.role === "CLIENT" && session.clientId
      ? { clientId: session.clientId }
      : {};

  const projects = await prisma.project.findMany({
    where,
    include: {
      client: true,
      tasks: { select: { id: true, status: true } },
      _count: {
        select: { infrastructures: true, documents: true, invoices: true },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <AppShell user={session}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            Projects
          </h1>
          <p className="text-[13px] text-on-surface-variant mt-1">
            All client builds, maintenance retainers, and technical vaults.
          </p>
        </div>
        <span className="font-mono text-xs text-on-surface-variant">
          {projects.length} Total Projects
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => {
          const stack = Array.isArray(project.techStackJson)
            ? (project.techStackJson as string[])
            : [];
          const progress = calcProjectProgress(project.tasks);
          return (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="bg-surface-container border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-4 hover:border-electric-indigo transition-colors"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-headline text-base font-semibold text-on-surface">
                    {project.name}
                  </h2>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-container-highest text-on-surface shrink-0">
                    {project.status}
                  </span>
                </div>
                <span className="text-xs text-on-primary-container font-medium">
                  {project.client.companyName}
                </span>
                <p className="text-[13px] text-on-surface-variant line-clamp-2">
                  {project.description}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {stack.slice(0, 3).map((tech) => (
                    <span
                      key={tech}
                      className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline-variant text-on-surface-variant"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-surface-container-lowest overflow-hidden">
                    <div
                      className="h-full bg-electric-indigo rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-on-surface tabular-nums">
                    {progress}%
                  </span>
                </div>

                <div className="pt-2 border-t border-outline-variant flex items-center justify-between text-[11px] text-on-surface-variant font-mono">
                  <span>
                    {project._count.infrastructures} infra · {project._count.documents} docs
                  </span>
                  <span>Due {formatDate(project.deadline)}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </AppShell>
  );
}
