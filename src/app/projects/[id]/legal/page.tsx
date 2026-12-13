import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { ProjectHeader } from "@/components/ProjectHeader";
import {
  LegalInvoicesClient,
  type InvoiceItem,
} from "@/components/LegalInvoicesClient";


export default async function ProjectLegalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "COLLABORATOR") redirect("/");

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      documents: {
        where: { category: { in: ["LEGAL", "SLA"] } },
      },
      invoices: { orderBy: { dueDate: "asc" } },
    },
  });

  if (!project) notFound();
  if (session.role === "CLIENT" && project.clientId !== session.clientId) {
    redirect("/");
  }

  const legalDoc = project.documents.find((d) => d.category === "LEGAL");
  const slaDoc = project.documents.find((d) => d.category === "SLA");

  const serializedInvoices: InvoiceItem[] = project.invoices.map((inv) => ({
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    termLabel: inv.termLabel,
    amount: inv.amount,
    status: inv.status,
    dueDate: inv.dueDate.toISOString(),
    paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
    proofFilePath: inv.proofFilePath,
    notes: inv.notes,
  }));

  return (
    <AppShell user={session}>
      <ProjectHeader project={project} userRole={session.role} />
      <LegalInvoicesClient
        projectId={project.id}
        projectName={project.name}
        clientName={project.client.companyName}
        clientAddress={project.client.billingAddress}
        contractDoc={
          legalDoc
            ? {
                id: legalDoc.id,
                title: legalDoc.title,
                contentMarkdown: legalDoc.contentMarkdown,
                filePath: legalDoc.filePath,
                metaJson: legalDoc.metaJson as Record<string, string> | null,
              }
            : null
        }
        slaDoc={
          slaDoc
            ? {
                id: slaDoc.id,
                title: slaDoc.title,
                contentMarkdown: slaDoc.contentMarkdown,
                metaJson: slaDoc.metaJson as Record<string, string> | null,
              }
            : null
        }
        initialInvoices={serializedInvoices}
        isSuperAdmin={session.role === "SUPER_ADMIN"}
      />
    </AppShell>
  );
}
