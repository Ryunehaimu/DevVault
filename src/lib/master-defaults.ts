import { prisma } from "./prisma";

export const DEFAULT_PROJECT_CATEGORIES = [
  { label: "E-Commerce", value: "E_COMMERCE", orderIdx: 1 },
  { label: "Custom Web App", value: "CUSTOM_WEB_APP", orderIdx: 2 },
  { label: "Mobile App", value: "MOBILE_APP", orderIdx: 3 },
  { label: "Company Profile", value: "COMPANY_PROFILE", orderIdx: 4 },
  { label: "Landing Page", value: "LANDING_PAGE", orderIdx: 5 },
];

export const DEFAULT_DOC_CATEGORIES = [
  { label: "Architecture & ERD", value: "ARCHITECTURE", orderIdx: 1 },
  { label: "Deployment Guide", value: "DEPLOYMENT", orderIdx: 2 },
  { label: "Client User Manual", value: "USER_MANUAL", orderIdx: 3 },
  { label: "Changelog", value: "CHANGELOG", orderIdx: 4 },
];

export async function ensureMasterDefaults(
  group: "PROJECT_CATEGORY" | "DOC_CATEGORY"
) {
  const count = await prisma.masterOption.count({ where: { group } });
  if (count > 0) return;

  const items =
    group === "PROJECT_CATEGORY"
      ? DEFAULT_PROJECT_CATEGORIES
      : DEFAULT_DOC_CATEGORIES;

  await prisma.masterOption.createMany({
    data: items.map((item) => ({
      group,
      label: item.label,
      value: item.value,
      orderIdx: item.orderIdx,
    })),
    skipDuplicates: true,
  });
}

export async function getMasterOptions(
  group: "PROJECT_CATEGORY" | "DOC_CATEGORY"
) {
  await ensureMasterDefaults(group);
  return prisma.masterOption.findMany({
    where: { group },
    orderBy: [{ orderIdx: "asc" }, { createdAt: "asc" }],
  });
}
