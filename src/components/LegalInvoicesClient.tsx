"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDate, formatIDR } from "@/lib/format";

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  termLabel: string;
  amount: number;
  status: "UNPAID" | "PARTIAL" | "PAID" | "OVERDUE";
  dueDate: string;
  paidAt: string | null;
  proofFilePath: string | null;
  notes: string | null;
}

export function LegalInvoicesClient({
  projectId,
  projectName,
  clientName,
  clientAddress,
  contractDoc,
  slaDoc,
  initialInvoices,
  isSuperAdmin,
}: {
  projectId: string;
  projectName: string;
  clientName: string;
  clientAddress: string;
  contractDoc: {
    id: string;
    title: string;
    contentMarkdown: string;
    filePath: string | null;
    metaJson: Record<string, string> | null;
  } | null;
  slaDoc: {
    title: string;
    contentMarkdown: string;
    metaJson: Record<string, string> | null;
  } | null;
  initialInvoices: InvoiceItem[];
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const [invoices, setInvoices] = useState<InvoiceItem[]>(initialInvoices);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingInvId, setEditingInvId] = useState<string | null>(null);
  const [termLabel, setTermLabel] = useState("Termin 2 (25%)");
  const [amount, setAmount] = useState("7500000");
  const [dueDate, setDueDate] = useState("");
  const [invStatus, setInvStatus] = useState<InvoiceItem["status"]>("UNPAID");
  const [printInvoice, setPrintInvoice] = useState<InvoiceItem | null>(null);
  const [contractFilePath, setContractFilePath] = useState<string | null>(
    contractDoc?.filePath || null
  );
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const contractMeta = contractDoc?.metaJson || {
    contractValue: "Rp 30.000.000",
    revisionQuota: "2/3 Revisions Used",
    fileName: "SPK-2026-019.pdf",
  };
  const slaMeta = slaDoc?.metaJson || {
    freeWarranty: "90 Days Post-Launch",
    responseTime: "< 4 Hours",
    warrantyExpiry: "Mar 28, 2027",
  };

  async function markAsPaid(id: string) {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id
          ? { ...inv, status: "PAID", paidAt: new Date().toISOString() }
          : inv
      )
    );
    await fetch(`/api/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PAID", proofFilePath: "transfer-verified.pdf" }),
    });
    router.refresh();
  }

  function openCreateInvoice() {
    setEditingInvId(null);
    setTermLabel("Termin 2 (25%)");
    setAmount("7500000");
    setDueDate("");
    setInvStatus("UNPAID");
    setCreateOpen(true);
  }

  function openEditInvoice(inv: InvoiceItem) {
    setEditingInvId(inv.id);
    setTermLabel(inv.termLabel);
    setAmount(String(inv.amount));
    setDueDate(inv.dueDate ? inv.dueDate.slice(0, 10) : "");
    setInvStatus(inv.status);
    setCreateOpen(true);
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (editingInvId) {
      const res = await fetch(`/api/invoices/${editingInvId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          termLabel,
          amount: Number(amount),
          status: invStatus,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setInvoices((prev) =>
          prev.map((inv) => (inv.id === editingInvId ? updated : inv))
        );
        setCreateOpen(false);
        router.refresh();
      }
      return;
    }

    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        termLabel,
        amount: Number(amount),
        dueDate: dueDate || undefined,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setInvoices((prev) => [...prev, created]);
      setCreateOpen(false);
      router.refresh();
    }
  }

  async function handleDeleteInvoice(inv: InvoiceItem) {
    if (!window.confirm(`Delete invoice "${inv.invoiceNumber}"?`)) return;
    setInvoices((prev) => prev.filter((i) => i.id !== inv.id));
    await fetch(`/api/invoices/${inv.id}`, { method: "DELETE" });
    router.refresh();
  }

  async function uploadFile(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) return null;
    const data = await res.json();
    return data.filePath || null;
  }

  async function handleContractUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !contractDoc) return;
    setUploadingId("contract");
    try {
      const filePath = await uploadFile(file);
      if (filePath) {
        await fetch(`/api/documents/${contractDoc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filePath }),
        });
        setContractFilePath(filePath);
        router.refresh();
      }
    } finally {
      setUploadingId(null);
    }
  }

  async function handleInvoiceProofUpload(
    invId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(invId);
    try {
      const filePath = await uploadFile(file);
      if (filePath) {
        await fetch(`/api/invoices/${invId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ proofFilePath: filePath }),
        });
        setInvoices((prev) =>
          prev.map((inv) =>
            inv.id === invId ? { ...inv, proofFilePath: filePath } : inv
          )
        );
        router.refresh();
      }
    } finally {
      setUploadingId(null);
    }
  }

  return (
    <>
      {/* Top 2-Column Cards: Contract & SLA */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch no-print">
        <article className="h-full bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-electric-indigo"
                  style={{ fontSize: "20px" }}
                >
                  gavel
                </span>
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Service Agreement &amp; Contract (SPK/MoU)
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-emerald-container text-on-emerald-container border border-emerald-accent/30 text-[11px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-accent" />
                <span>Signed</span>
              </span>
            </header>

            <p className="text-sm text-on-surface-variant">
              {contractDoc?.contentMarkdown ||
                `End-to-end development and delivery agreement for ${projectName}.`}
            </p>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="p-2.5 rounded bg-surface-container-low border border-outline-variant">
                <span className="text-[11px] font-medium text-on-surface-variant block">
                  Contract Value
                </span>
                <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                  {contractMeta.contractValue}
                </span>
              </div>
              <div className="p-2.5 rounded bg-surface-container-low border border-outline-variant">
                <span className="text-[11px] font-medium text-on-surface-variant block">
                  Revision Quota
                </span>
                <span className="font-headline text-lg font-semibold text-on-amber-container tabular-nums">
                  {contractMeta.revisionQuota}
                </span>
              </div>
            </div>
          </div>

          <footer className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs text-on-surface-variant">
              {contractFilePath
                ? contractFilePath.split("/").pop()
                : contractMeta.fileName}
            </span>
            <div className="flex items-center gap-2">
              {isSuperAdmin && contractDoc && (
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-electric-indigo text-[13px] font-medium">
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: "16px" }}
                  >
                    upload_file
                  </span>
                  <span>
                    {uploadingId === "contract" ? "Uploading..." : "Upload SPK"}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,image/*"
                    className="hidden"
                    onChange={handleContractUpload}
                  />
                </label>
              )}
              {contractFilePath && (
                <a
                  href={contractFilePath}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:bg-surface-container-highest text-[13px] font-medium"
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: "16px" }}
                  >
                    download
                  </span>
                  <span>View File</span>
                </a>
              )}
            </div>
          </footer>
        </article>

        <article className="h-full bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-electric-indigo"
                  style={{ fontSize: "20px" }}
                >
                  verified_user
                </span>
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Service Level Agreement (SLA)
                </h2>
              </div>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container">
                Active Coverage
              </span>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-1">
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Free Warranty
                </span>
                <span className="font-headline text-base font-semibold text-on-surface">
                  {slaMeta.freeWarranty}
                </span>
              </div>
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-1">
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Response Time
                </span>
                <span className="font-headline text-base font-semibold text-on-emerald-container tabular-nums">
                  {slaMeta.responseTime}
                </span>
              </div>
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-1">
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Warranty Expiry
                </span>
                <span className="font-headline text-base font-semibold text-on-surface tabular-nums">
                  {slaMeta.warrantyExpiry}
                </span>
              </div>
            </div>

            <p className="text-[13px] text-on-surface-variant">
              {slaDoc?.contentMarkdown ||
                "Covers critical production bugs, payment gateway patches, and server uptime monitoring."}
            </p>
          </div>

          <footer className="pt-4 border-t border-outline-variant flex items-center justify-between">
            <span className="text-[11px] font-medium text-on-surface-variant">
              Uptime target: 99.9% monthly
            </span>
            <span className="font-mono text-xs text-on-emerald-container tabular-nums">
              0 SLA Breaches
            </span>
          </footer>
        </article>
      </section>

      {/* Bottom Full-Width Card: Payment Milestones & Invoices */}
      <section className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4 no-print">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Payment Milestones &amp; Invoices
            </h2>
            <p className="text-[13px] text-on-surface-variant">
              Track term payments, verify transfer receipts, and export tax-ready PDFs.
            </p>
          </div>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={openCreateInvoice}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-primary text-on-primary hover:bg-electric-indigo text-[13px] font-medium"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: "18px" }}
              >
                add
              </span>
              <span>Create Invoice</span>
            </button>
          )}
        </header>

        <div className="w-full overflow-x-auto bg-surface-container border border-outline-variant rounded-md">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-lowest">
                <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                  Invoice Number
                </th>
                <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                  Payment Term
                </th>
                <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant text-right">
                  Amount
                </th>
                <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                  Due Date
                </th>
                <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                  Status
                </th>
                <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {invoices.map((inv) => {
                const badgeClass =
                  inv.status === "PAID"
                    ? "bg-emerald-container text-on-emerald-container border-emerald-accent/30"
                    : inv.status === "OVERDUE"
                    ? "bg-rose-container text-on-rose-container border-rose-accent/30"
                    : "bg-amber-container text-on-amber-container border-amber-accent/30";

                return (
                  <tr key={inv.id} className="hover:bg-surface-container-high/40">
                    <td className="px-4 py-4 font-mono text-xs text-on-surface">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-4 text-sm text-on-surface">
                      {inv.termLabel}
                    </td>
                    <td className="px-4 py-4 text-sm text-on-surface tabular-nums text-right">
                      {formatIDR(inv.amount)}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-on-surface-variant tabular-nums">
                      {formatDate(inv.dueDate)}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-sm border text-[11px] font-medium ${badgeClass}`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {inv.proofFilePath && (
                          <a
                            href={
                              inv.proofFilePath.startsWith("/")
                                ? inv.proofFilePath
                                : "#"
                            }
                            target="_blank"
                            rel="noreferrer"
                            title="View uploaded payment proof"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-container/60 border border-emerald-accent/30 text-on-emerald-container text-[11px] font-medium"
                          >
                            <span
                              className="material-symbols-outlined"
                              style={{ fontSize: "14px" }}
                            >
                              receipt
                            </span>
                            <span>Proof</span>
                          </a>
                        )}
                        {isSuperAdmin && (
                          <label
                            title="Upload payment proof"
                            className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:border-electric-indigo text-[11px] font-medium"
                          >
                            <span
                              className="material-symbols-outlined"
                              style={{ fontSize: "14px" }}
                            >
                              upload
                            </span>
                            <span>
                              {uploadingId === inv.id ? "..." : "Upload"}
                            </span>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              className="hidden"
                              onChange={(e) =>
                                handleInvoiceProofUpload(inv.id, e)
                              }
                            />
                          </label>
                        )}
                        {isSuperAdmin && inv.status !== "PAID" && (
                          <button
                            type="button"
                            onClick={() => markAsPaid(inv.id)}
                            className="inline-flex items-center px-2.5 py-1 rounded bg-primary text-on-primary hover:bg-electric-indigo text-[11px] font-medium"
                          >
                            Mark as Paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPrintInvoice(inv)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:bg-surface-container-highest text-[11px] font-medium"
                        >
                          <span
                            className="material-symbols-outlined"
                            style={{ fontSize: "14px" }}
                          >
                            download
                          </span>
                          <span>PDF</span>
                        </button>
                        {isSuperAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditInvoice(inv)}
                              title="Edit invoice"
                              className="inline-flex items-center px-2 py-1 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:border-electric-indigo text-[11px]"
                            >
                              <span
                                className="material-symbols-outlined"
                                style={{ fontSize: "14px" }}
                              >
                                edit
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteInvoice(inv)}
                              title="Delete invoice"
                              className="inline-flex items-center px-2 py-1 rounded bg-rose-container/60 border border-rose-accent/30 text-on-rose-container hover:bg-rose-container text-[11px]"
                            >
                              <span
                                className="material-symbols-outlined"
                                style={{ fontSize: "14px" }}
                              >
                                delete
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create Invoice Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 no-print"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              {editingInvId
                ? "Edit Invoice Milestone"
                : "Create Payment Milestone Invoice"}
            </h2>
            <form onSubmit={handleCreateInvoice} className="flex flex-col gap-3">
              <input
                required
                placeholder="Payment Term (e.g. DP 50%, Pelunasan)"
                value={termLabel}
                onChange={(e) => setTermLabel(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <input
                required
                type="number"
                placeholder="Amount (IDR)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
              />
              {editingInvId ? (
                <select
                  value={invStatus}
                  onChange={(e) =>
                    setInvStatus(e.target.value as InvoiceItem["status"])
                  }
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                >
                  <option value="UNPAID">UNPAID</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="PAID">PAID</option>
                  <option value="OVERDUE">OVERDUE</option>
                </select>
              ) : (
                <input
                  required
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                />
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded bg-surface-container-high text-sm text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-medium"
                >
                  {editingInvId ? "Update Invoice" : "Generate Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {printInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setPrintInvoice(null)}
        >
          <div
            className="w-full max-w-2xl bg-white text-slate-900 rounded-md p-8 flex flex-col gap-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">INVOICE</h2>
                <p className="font-mono text-sm text-slate-600">
                  {printInvoice.invoiceNumber}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="font-bold text-slate-900">DevVault Studio</p>
                <p className="text-slate-600">Principal Software Agency</p>
                <p className="text-slate-600">billing@devvault.studio</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs uppercase text-slate-500 font-semibold">
                  Billed To
                </p>
                <p className="font-semibold text-slate-900">{clientName}</p>
                <p className="text-slate-600">{clientAddress}</p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase text-slate-500 font-semibold">
                  Project
                </p>
                <p className="font-semibold text-slate-900">{projectName}</p>
                <p className="text-slate-600">
                  Due Date: {formatDate(printInvoice.dueDate)}
                </p>
              </div>
            </div>

            <table className="w-full text-left border-collapse border-t border-b border-slate-200">
              <thead>
                <tr className="text-xs uppercase text-slate-500 border-b border-slate-200">
                  <th className="py-2">Description / Milestone</th>
                  <th className="py-2 text-right">Status</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-4 font-medium">{printInvoice.termLabel}</td>
                  <td className="py-4 text-right font-mono text-xs">
                    {printInvoice.status}
                  </td>
                  <td className="py-4 text-right font-bold tabular-nums">
                    {formatIDR(printInvoice.amount)}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="flex items-center justify-between pt-2 no-print">
              <button
                type="button"
                onClick={() => setPrintInvoice(null)}
                className="px-4 py-2 rounded bg-slate-200 text-slate-800 text-sm font-medium"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                Print / Save as PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
