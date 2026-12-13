import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

function encryptSecret(plaintext: string): string {
  const raw = process.env.ENCRYPTION_KEY || "devvault_32byte_aes_256_gcm_key!";
  const key = crypto.createHash("sha256").update(raw).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

async function main() {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: "admin" },
  });
  if (existingAdmin) {
    console.log("Database already seeded. Skipping.");
    return;
  }

  const passwordHash = await bcrypt.hash("wajanpanci123", 10);

  // Clients
  const klinik = await prisma.client.create({
    data: {
      name: "Klinik Sehat Group",
      companyName: "Klinik Sehat Group",
      picName: "Dr. Budi Santoso",
      whatsapp: "+62 812-8890-1122",
      email: "budi@kliniksehat.id",
      billingAddress: "Jl. Jend. Sudirman Kav. 45, Jakarta Selatan 12930",
      notes: "Prioritize Midtrans Snap & BPJS pharmacy webhook SLA.",
    },
  });

  const kasir = await prisma.client.create({
    data: {
      name: "PT Kasir Digital",
      companyName: "PT Kasir Digital Nusantara",
      picName: "Andi Wijaya",
      whatsapp: "+62 811-2233-4455",
      email: "andi@kasirpos.co.id",
      billingAddress: "Jl. Asia Afrika No. 88, Bandung 40111",
    },
  });

  const nusantara = await prisma.client.create({
    data: {
      name: "Univ. Nusantara",
      companyName: "Universitas Nusantara",
      picName: "Prof. Hendra",
      whatsapp: "+62 813-5566-7788",
      email: "it@nusantara-edu.ac.id",
      billingAddress: "Jl. Pendidikan No. 12, Yogyakarta 55281",
    },
  });

  const karyatech = await prisma.client.create({
    data: {
      name: "KaryaTech ID",
      companyName: "PT KaryaTech Indonesia",
      picName: "Sinta Dewi",
      whatsapp: "+62 817-9900-1122",
      email: "sinta@karyacloud.id",
      billingAddress: "BSD Green Office Park 9, Tangerang 15345",
    },
  });

  // Single Super Admin user
  await prisma.user.create({
    data: {
      name: "admin",
      email: "admin",
      passwordHash,
      role: "SUPER_ADMIN",
      avatarInitials: "AD",
      twoFactorEnabled: false,
    },
  });

  const now = new Date();
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 86400000);

  // Project 1: E-Commerce Klinik Sehat
  const pKlinik = await prisma.project.create({
    data: {
      clientId: klinik.id,
      name: "E-Commerce Klinik Sehat",
      slug: "ecommerce-klinik-sehat",
      description:
        "End-to-end e-commerce storefront, pharmacist prescription verification portal, and Midtrans Snap payment integration.",
      category: "E_COMMERCE",
      status: "MAINTENANCE",
      techStackJson: ["Next.js", "Laravel", "MySQL", "Redis"],
      techVersionsJson: {
        Framework: "Next.js 15 + Laravel 11",
        Runtime: "Node.js 20 + PHP 8.3",
        Database: "MySQL 8.0",
        Cache: "Redis 7.2",
      },
      repoUrl: "devvault/klinik-sehat-web",
      prodUrl: "https://kliniksehat.id",
      stagingUrl: "https://staging.kliniksehat.id",
      figmaUrl: "https://figma.com/file/klinik-sehat-ui",
      startDate: daysFromNow(-120),
      deadline: daysFromNow(15),
    },
  });

  // Project 2: Fintech KasirPOS Mobile
  const pKasir = await prisma.project.create({
    data: {
      clientId: kasir.id,
      name: "Fintech KasirPOS Mobile",
      slug: "fintech-kasirpos-mobile",
      description:
        "Mobile POS and QRIS merchant settlement app with offline-first sync and thermal receipt printing.",
      category: "MOBILE_APP",
      status: "ON_PROGRESS",
      techStackJson: ["React Native", "Supabase", "TypeScript"],
      techVersionsJson: {
        Framework: "React Native 0.76",
        Backend: "Supabase PostgreSQL 16",
      },
      repoUrl: "devvault/kasirpos-mobile",
      prodUrl: "https://kasirpos.co.id",
      startDate: daysFromNow(-60),
      deadline: daysFromNow(30),
    },
  });

  // Project 3: Portal Akademik Nusantara
  const pNusantara = await prisma.project.create({
    data: {
      clientId: nusantara.id,
      name: "Portal Akademik Nusantara",
      slug: "portal-akademik-nusantara",
      description:
        "University SIAKAD portal for KRS enrollment, lecturer grading, and tuition virtual account billing.",
      category: "CUSTOM_WEB_APP",
      status: "ON_PROGRESS",
      techStackJson: ["Next.js", "Supabase", "PostgreSQL"],
      repoUrl: "devvault/siakad-nusantara",
      prodUrl: "https://nusantara-edu.ac.id",
      startDate: daysFromNow(-45),
      deadline: daysFromNow(43),
    },
  });

  // Project 4: SaaS HRIS KaryaCloud
  const pKarya = await prisma.project.create({
    data: {
      clientId: karyatech.id,
      name: "SaaS HRIS KaryaCloud",
      slug: "saas-hris-karyacloud",
      description:
        "Multi-tenant HRIS with geofenced attendance, PPh 21 payroll automation, and BPJS export.",
      category: "CUSTOM_WEB_APP",
      status: "ON_PROGRESS",
      techStackJson: ["Laravel", "Next.js", "MySQL"],
      repoUrl: "devvault/karyacloud-hris",
      prodUrl: "https://app.karyacloud.id",
      startDate: daysFromNow(-90),
      deadline: daysFromNow(7),
    },
  });

  // Project 5: Completed Project
  await prisma.project.create({
    data: {
      clientId: karyatech.id,
      name: "KaryaCloud Marketing Landing",
      slug: "karyacloud-marketing-landing",
      description:
        "High-converting SaaS landing page with interactive pricing calculator and blog CMS.",
      category: "LANDING_PAGE",
      status: "COMPLETED",
      techStackJson: ["Next.js", "Tailwind CSS"],
      prodUrl: "https://karyacloud.id",
      startDate: daysFromNow(-180),
      deadline: daysFromNow(-150),
      handoverDate: daysFromNow(-152),
    },
  });

  // Infrastructures
  await prisma.infrastructure.createMany({
    data: [
      {
        projectId: pKlinik.id,
        type: "DOMAIN",
        provider: "Cloudflare",
        nameOrIp: "kliniksehat.id",
        ownership: "AGENCY",
        autoRenew: true,
        registeredAt: daysFromNow(-125),
        expiredAt: daysFromNow(240),
        panelUrl: "https://dash.cloudflare.com/kliniksehat",
        username: "ops@devvault.studio",
        encryptedSecret: encryptSecret("cf_KlinikSehat#2026!"),
      },
      {
        projectId: pKlinik.id,
        type: "HOSTING",
        provider: "DigitalOcean VPS (SGP1)",
        nameOrIp: "103.145.226.84",
        specs: "2 vCPU / 4GB RAM / 80GB NVMe",
        ownership: "AGENCY",
        autoRenew: true,
        registeredAt: daysFromNow(-124),
        expiredAt: daysFromNow(240),
        panelUrl: "https://cloud.digitalocean.com/droplets/41928",
        username: "deploy@103.145.226.84",
        encryptedSecret: encryptSecret("do_Sgp1!Root$9921"),
      },
      {
        projectId: pKasir.id,
        type: "DOMAIN",
        provider: "Cloudflare Registrar",
        nameOrIp: "kasirpos.co.id",
        ownership: "AGENCY",
        autoRenew: false,
        registeredAt: daysFromNow(-363),
        expiredAt: daysFromNow(2),
        panelUrl: "https://dash.cloudflare.com/kasirpos",
        username: "ops@devvault.studio",
        encryptedSecret: encryptSecret("cf_KasirPOS#2026"),
      },
      {
        projectId: pKarya.id,
        type: "HOSTING",
        provider: "DigitalOcean Droplet",
        nameOrIp: "vps-karyacloud-sgp1",
        specs: "4 vCPU / 8GB RAM / 160GB SSD",
        ownership: "AGENCY",
        autoRenew: false,
        registeredAt: daysFromNow(-358),
        expiredAt: daysFromNow(7),
        panelUrl: "https://cloud.digitalocean.com/droplets/55210",
        username: "root@159.223.44.12",
        encryptedSecret: encryptSecret("do_KaryaCloud!881"),
      },
      {
        projectId: pNusantara.id,
        type: "DOMAIN",
        provider: "Niagahoster DNS",
        nameOrIp: "nusantara-edu.ac.id",
        ownership: "CLIENT",
        autoRenew: true,
        registeredAt: daysFromNow(-354),
        expiredAt: daysFromNow(11),
        panelUrl: "https://panel.niagahoster.co.id",
        username: "it@nusantara-edu.ac.id",
        encryptedSecret: encryptSecret("nh_Nusantara#2026"),
      },
    ],
  });

  // Encrypted Environment (.env) for Klinik Sehat
  const klinikEnv = [
    "APP_ENV=production",
    "APP_KEY=base64:9xKpL2mQ8vR4tY7wZ1nB5cM3fH6jD0sA=",
    "APP_URL=https://kliniksehat.id",
    "DB_HOST=10.104.0.2",
    "DB_DATABASE=kliniksehat_prod",
    "DB_PASSWORD=ks_db_98a7f6e5d4c3b2a1",
    "MIDTRANS_IS_PRODUCTION=true",
    "MIDTRANS_SERVER_KEY=Mid-server-7Yp9Xq2Lm8Vk4Rt1",
    "REDIS_PASSWORD=rds_Klinik2026!Sec",
  ].join("\n");

  const thirdPartyKeys = [
    {
      name: "Midtrans Snap Gateway",
      category: "Payment",
      keyPreview: "Mid-client-••••••••••4Rt1",
      secretKey: "Mid-server-7Yp9Xq2Lm8Vk4Rt1",
      status: "Live",
    },
    {
      name: "Resend Transactional SMTP",
      category: "Email",
      keyPreview: "re_••••••••••••••92kL",
      secretKey: "re_8812399123_92kL",
      status: "Active",
    },
    {
      name: "Cloudflare R2 Bucket",
      category: "Storage",
      keyPreview: "r2_••••••••••••••88mP",
      secretKey: "r2_secret_991288mP",
      status: "Active",
    },
  ];

  await prisma.environment.create({
    data: {
      projectId: pKlinik.id,
      envType: "PRODUCTION",
      encryptedEnvContent: encryptSecret(klinikEnv),
      dbHost: "10.104.0.2",
      dbPort: "3306",
      dbName: "kliniksehat_prod",
      dbUser: "klinik_app",
      dbAdminUrl: "https://pma.kliniksehat.id",
      encryptedDbPass: encryptSecret("ks_db_98a7f6e5d4c3b2a1"),
      adminAppEmail: "superadmin@kliniksehat.id",
      encryptedAdminAppPass: encryptSecret("KlinikAdmin#2026!"),
      encryptedThirdParty: encryptSecret(JSON.stringify(thirdPartyKeys)),
    },
  });

  // Documents (Tech Docs + Legal/SLA)
  await prisma.document.createMany({
    data: [
      {
        projectId: pKlinik.id,
        category: "DEPLOYMENT",
        title: "Production Deployment & Cronjob Setup",
        isClientVisible: false,
        updatedBy: "Arif Rahman",
        contentMarkdown: `## 1. Pull & Build Release

Connect via SSH as the deploy user, pull the tagged release branch, and install production dependencies without dev packages.

## 2. Run Migrations & Restart Workers

Execute database migrations safely, warm the route cache, and reload Supervisor queue workers before verifying the cronjob scheduler.

\`\`\`bash
# 1. Pull latest production tag
cd /var/www/kliniksehat-api && git pull origin main
composer install --no-dev --optimize-autoloader

# 2. Migrate & warm caches
php artisan migrate --force
php artisan config:cache && php artisan queue:restart

# 3. Verify Laravel scheduler cronjob
* * * * * cd /var/www/kliniksehat-api && php artisan schedule:run >> /dev/null 2>&1
\`\`\`

## 3. Post-Deploy Health Check

Confirm the /api/health endpoint returns HTTP 200 and that Redis queue workers report active status in Supervisor.`,
      },
      {
        projectId: pKlinik.id,
        category: "ARCHITECTURE",
        title: "Database Schema & Midtrans Webhook Flow",
        isClientVisible: false,
        updatedBy: "Arif Rahman",
        contentMarkdown: `## System Architecture

- Next.js 15 App Router storefront served via Cloudflare CDN.
- Laravel 11 REST API handling prescriptions, Midtrans Snap tokens, and inventory locks.

## Midtrans Webhook Verification

Always verify SHA-512 signature_key before marking an order as PAID.`,
      },
      {
        projectId: pKlinik.id,
        category: "USER_MANUAL",
        title: "Pharmacist Prescription Approval Guide",
        isClientVisible: true,
        updatedBy: "Arif Rahman",
        contentMarkdown: `## Reviewing Uploaded Prescriptions

- Log in to the Pharmacist Portal at https://kliniksehat.id/admin.
- Open Orders -> Pending Prescription Verification.
- Verify doctor signature and approve or request clarification via WhatsApp.`,
      },
      {
        projectId: pKlinik.id,
        category: "LEGAL",
        title: "Service Agreement & Contract (SPK/MoU)",
        isClientVisible: true,
        updatedBy: "Arif Rahman",
        contentMarkdown:
          "End-to-end development of the Klinik Sehat e-commerce storefront, pharmacist prescription verification portal, and Midtrans Snap payment integration.",
        metaJson: {
          contractValue: "Rp 30.000.000",
          revisionQuota: "2/3 Revisions Used",
          fileName: "SPK-2026-KS-019.pdf",
        },
      },
      {
        projectId: pKlinik.id,
        category: "SLA",
        title: "Service Level Agreement (SLA)",
        isClientVisible: true,
        updatedBy: "Arif Rahman",
        contentMarkdown:
          "Covers critical production bugs, checkout gateway patches, and server uptime monitoring. Feature additions outside the signed SPK are billed separately.",
        metaJson: {
          freeWarranty: "90 Days Post-Launch",
          responseTime: "< 4 Hours",
          warrantyExpiry: "Mar 28, 2027",
        },
      },
    ],
  });

  // Invoices
  await prisma.invoice.createMany({
    data: [
      {
        projectId: pKlinik.id,
        invoiceNumber: "INV-2026-041",
        termLabel: "DP 50%",
        amount: 15000000,
        status: "PAID",
        dueDate: daysFromNow(-33),
        paidAt: daysFromNow(-34),
        proofFilePath: "bca-transfer-dp50.pdf",
      },
      {
        projectId: pKlinik.id,
        invoiceNumber: "INV-2026-048",
        termLabel: "Pelunasan 50%",
        amount: 15000000,
        status: "UNPAID",
        dueDate: daysFromNow(15),
      },
      {
        projectId: pKasir.id,
        invoiceNumber: "INV-2026-042",
        termLabel: "Termin 2 (25%)",
        amount: 7500000,
        status: "UNPAID",
        dueDate: daysFromNow(5),
      },
      {
        projectId: pKarya.id,
        invoiceNumber: "INV-2026-039",
        termLabel: "Pelunasan 50%",
        amount: 5000000,
        status: "OVERDUE",
        dueDate: daysFromNow(-8),
      },
    ],
  });

  // Kanban Tasks for Klinik Sehat (7 Done out of 9 = 78%)
  await prisma.task.createMany({
    data: [
      {
        projectId: pKlinik.id,
        title: "Sync BPJS pharmacy stock webhook",
        status: "BACKLOG",
        priority: "MEDIUM",
        tag: "API",
        dueDate: daysFromNow(13),
        assigneeInitials: "AR",
        checklistJson: [
          { id: "1", text: "Map SKU codes", done: false },
          { id: "2", text: "Test sandbox webhook", done: false },
        ],
      },
      {
        projectId: pKlinik.id,
        title: "Build Midtrans Snap checkout modal",
        status: "IN_PROGRESS",
        priority: "HIGH",
        tag: "Frontend",
        dueDate: daysFromNow(5),
        assigneeInitials: "AR",
        checklistJson: [
          { id: "1", text: "Snap.js integration", done: true },
          { id: "2", text: "Handle pending/error callbacks", done: false },
        ],
      },
      {
        projectId: pKlinik.id,
        title: "Prescription upload & pharmacist approval flow",
        status: "REVIEW",
        priority: "MEDIUM",
        tag: "API",
        dueDate: daysFromNow(2),
        assigneeInitials: "RK",
        checklistJson: [
          { id: "1", text: "R2 signed upload URL", done: true },
          { id: "2", text: "Admin approval action", done: true },
        ],
      },
      {
        projectId: pKlinik.id,
        title: "Configure Nginx SSL & Cloudflare WAF",
        status: "DONE",
        priority: "HIGH",
        tag: "Infra",
        dueDate: daysFromNow(-5),
        assigneeInitials: "AR",
        checklistJson: [
          { id: "1", text: "Origin cert installed", done: true },
        ],
      },
      {
        projectId: pKlinik.id,
        title: "Product catalog & category facet filters",
        status: "DONE",
        priority: "MEDIUM",
        tag: "Frontend",
        dueDate: daysFromNow(-9),
        assigneeInitials: "RK",
        checklistJson: [
          { id: "1", text: "Faceted search UI", done: true },
        ],
      },
      {
        projectId: pKlinik.id,
        title: "Cart & checkout inventory reservation",
        status: "DONE",
        priority: "HIGH",
        tag: "API",
        dueDate: daysFromNow(-12),
        assigneeInitials: "AR",
      },
      {
        projectId: pKlinik.id,
        title: "Automated WhatsApp order status notification",
        status: "DONE",
        priority: "LOW",
        tag: "API",
        dueDate: daysFromNow(-14),
        assigneeInitials: "RK",
      },
    ],
  });

  // Tasks for KasirPOS
  await prisma.task.createMany({
    data: [
      {
        projectId: pKasir.id,
        title: "Offline SQLite sync queue",
        status: "DONE",
        priority: "HIGH",
        tag: "Mobile",
        assigneeInitials: "AR",
      },
      {
        projectId: pKasir.id,
        title: "QRIS dynamic invoice generator",
        status: "IN_PROGRESS",
        priority: "HIGH",
        tag: "API",
        assigneeInitials: "RK",
      },
    ],
  });

  // Tasks for KaryaCloud
  await prisma.task.createMany({
    data: [
      {
        projectId: pKarya.id,
        title: "PPh 21 TER 2026 tax calculation",
        status: "DONE",
        priority: "HIGH",
        tag: "API",
        assigneeInitials: "AR",
      },
      {
        projectId: pKarya.id,
        title: "Geofenced selfie attendance",
        status: "DONE",
        priority: "MEDIUM",
        tag: "Frontend",
        assigneeInitials: "RK",
      },
    ],
  });

  console.log("DevVault seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
