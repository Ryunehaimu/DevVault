import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { ClientsManager } from "@/components/ClientsManager";


export default async function ClientsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "SUPER_ADMIN") redirect("/");

  const clients = await prisma.client.findMany({
    include: { _count: { select: { projects: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AppShell user={session}>
      <ClientsManager
        initialClients={clients}
        canEdit={true}
        canDelete={session.role === "SUPER_ADMIN"}
      />
    </AppShell>
  );
}
