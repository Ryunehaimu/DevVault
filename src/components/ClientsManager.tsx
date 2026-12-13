"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ClientItem {
  id: string;
  companyName: string;
  picName: string;
  whatsapp: string;
  email: string;
  billingAddress: string;
  notes: string | null;
  _count: { projects: number };
}

function formatWhatsAppInput(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    digits = "62" + digits.slice(1);
  } else if (!digits.startsWith("62")) {
    digits = "62" + digits;
  }
  const rest = digits.slice(2);
  const p1 = rest.slice(0, 3);
  const p2 = rest.slice(3, 7);
  const p3 = rest.slice(7, 12);
  const parts = [p1, p2, p3].filter(Boolean);
  return "+62" + (parts.length ? " " + parts.join("-") : "");
}

function toWhatsAppUrl(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    digits = "62" + digits.slice(1);
  } else if (digits && !digits.startsWith("62")) {
    digits = "62" + digits;
  }
  return `https://wa.me/${digits}`;
}

export function ClientsManager({
  initialClients,
  canEdit,
  canDelete = false,
}: {
  initialClients: ClientItem[];
  canEdit: boolean;
  canDelete?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [picName, setPicName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditingId(null);
    setCompanyName("");
    setPicName("");
    setWhatsapp("");
    setEmail("");
    setBillingAddress("");
    setNotes("");
    setOpen(true);
  }

  function openEdit(c: ClientItem) {
    setEditingId(c.id);
    setCompanyName(c.companyName);
    setPicName(c.picName);
    setWhatsapp(c.whatsapp);
    setEmail(c.email);
    setBillingAddress(c.billingAddress);
    setNotes(c.notes || "");
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/clients/${editingId}` : "/api/clients";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: companyName,
          companyName,
          picName,
          whatsapp,
          email,
          billingAddress,
          notes: notes || null,
        }),
      });
      if (res.ok) {
        setOpen(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: ClientItem) {
    if (
      !window.confirm(
        `Delete client "${c.companyName}"? This will also remove its projects.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/clients/${c.id}`, { method: "DELETE" });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            Clients
          </h1>
          <p className="text-[13px] text-on-surface-variant mt-1">
            Client profiles, PIC contacts, WhatsApp numbers, and billing details.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary hover:bg-electric-indigo text-[13px] font-medium"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              person_add
            </span>
            <span>Add Client</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {initialClients.map((c) => (
          <article
            key={c.id}
            className="bg-surface-container border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-headline text-base font-semibold text-on-surface">
                  {c.companyName}
                </h2>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container shrink-0">
                  {c._count.projects} Projects
                </span>
              </div>
              <div className="text-[13px] text-on-surface-variant flex flex-col gap-1">
                <span>PIC: {c.picName}</span>
                <span className="font-mono text-xs">{c.email}</span>
                <span className="font-mono text-xs text-on-emerald-container">
                  WA: {c.whatsapp}
                </span>
              </div>
              {c.billingAddress && (
                <p className="text-xs text-on-surface-variant pt-2 border-t border-outline-variant">
                  {c.billingAddress}
                </p>
              )}
              {c.notes && (
                <p className="text-xs text-on-amber-container bg-amber-container/40 px-2.5 py-1.5 rounded">
                  {c.notes}
                </p>
              )}
            </div>

            {(canEdit || canDelete || c.whatsapp) && (
              <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
                {c.whatsapp ? (
                  <a
                    href={toWhatsAppUrl(c.whatsapp)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-container/60 border border-emerald-accent/30 text-xs font-medium text-on-emerald-container hover:bg-emerald-container"
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: "14px" }}
                    >
                      chat
                    </span>
                    <span>Chat WA</span>
                  </a>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-container-high border border-outline-variant text-xs text-on-surface hover:border-electric-indigo"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: "14px" }}
                      >
                        edit
                      </span>
                      <span>Edit</span>
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-container/60 border border-rose-accent/30 text-xs text-on-rose-container hover:bg-rose-container"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: "14px" }}
                      >
                        delete
                      </span>
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </article>
        ))}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              {editingId ? "Edit Client" : "Add New Client"}
            </h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <input
                required
                placeholder="Company / Client Name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <input
                required
                placeholder="PIC Name"
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <input
                required
                type="tel"
                inputMode="tel"
                placeholder="+62 812-3456-7890"
                value={whatsapp}
                onChange={(e) => setWhatsapp(formatWhatsAppInput(e.target.value))}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
              />
              <textarea
                rows={2}
                placeholder="Billing Address"
                value={billingAddress}
                onChange={(e) => setBillingAddress(e.target.value)}
                className="p-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <input
                placeholder="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 rounded bg-surface-container-high text-sm text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-medium"
                >
                  {saving ? "Saving..." : editingId ? "Update Client" : "Save Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
