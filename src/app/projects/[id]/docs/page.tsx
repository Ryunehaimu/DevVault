import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canEditProject, getSession } from "@/lib/auth";
import { getMasterOptions } from "@/lib/master-defaults";
import { AppShell } from "@/components/AppShell";
import { ProjectHeader } from "@/components/ProjectHeader";
import { DocsClient, type DocItem } from "@/components/DocsClient";
import { RepoBranchStatus } from "@/components/RepoBranchStatus";


export default async function ProjectDocsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const docCategories = await getMasterOptions("DOC_CATEGORY");
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      documents: {
        where: {
          category: {
            notIn: ["LEGAL", "SLA"],
          },
          ...(session.role === "CLIENT" ? { isClientVisible: true } : {}),
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!project) notFound();
  if (session.role === "CLIENT" && project.clientId !== session.clientId) {
    redirect("/");
  }

  const stack = Array.isArray(project.techStackJson)
    ? (project.techStackJson as string[])
    : [];

  const serializedDocs: DocItem[] = project.documents.map((d) => ({
    id: d.id,
    category: d.category as DocItem["category"],
    title: d.title,
    contentMarkdown: d.contentMarkdown,
    filePath: d.filePath,
    isClientVisible: d.isClientVisible,
    updatedBy: d.updatedBy,
    updatedAt: d.updatedAt.toISOString(),
  }));

  const hasEditAccess = await canEditProject(session, project.id);
  const isMaskedReadOnly = session.role === "COLLABORATOR" && !hasEditAccess;

  return (
    <AppShell user={session}>
      <ProjectHeader
        project={project}
        userRole={session.role}
        readOnlyBadge={isMaskedReadOnly}
      />
      <RepoBranchStatus projectId={project.id} repoUrl={project.repoUrl} />
      <DocsClient
        projectId={project.id}
        techStack={stack}
        initialDocs={serializedDocs}
        categories={docCategories.map((c) => ({
          value: c.value,
          label: c.label,
        }))}
        canEdit={hasEditAccess}
      />
    </AppShell>
  );
}
