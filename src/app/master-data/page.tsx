import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getMasterOptions } from "@/lib/master-defaults";
import { AppShell } from "@/components/AppShell";
import {
  MasterDataClient,
  type MasterOptionItem,
} from "@/components/MasterDataClient";

export default async function MasterDataPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "SUPER_ADMIN") redirect("/");

  const [projectCats, docCats] = await Promise.all([
    getMasterOptions("PROJECT_CATEGORY"),
    getMasterOptions("DOC_CATEGORY"),
  ]);

  const initialOptions: MasterOptionItem[] = [...projectCats, ...docCats].map(
    (o) => ({
      id: o.id,
      group: o.group,
      label: o.label,
      value: o.value,
      orderIdx: o.orderIdx,
    })
  );

  return (
    <AppShell user={session}>
      <div>
        <h1 className="font-headline text-2xl font-semibold text-on-surface">
          Master Dropdowns
        </h1>
        <p className="text-[13px] text-on-surface-variant mt-1">
          Manage reusable dropdown categories for Projects and Documentation.
        </p>
      </div>
      <MasterDataClient initialOptions={initialOptions} />
    </AppShell>
  );
}
