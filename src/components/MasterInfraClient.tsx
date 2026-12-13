"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { RenewInfraButton } from "./RenewInfraButton";

export interface MasterInfraItem {
  id: string;
  linkedProjects: Array<{ id: string; name: string }>;
  type: "DOMAIN" | "HOSTING";
  provider: string;
  nameOrIp: string;
  specs: string | null;
  ownership: "AGENCY" | "CLIENT";
  autoRenew: boolean;
  expiredAt: string;
  panelUrl: string | null;
  username: string | null;
  daysLeft: number;
}

export function MasterInfraClient({
  infrastructures,
  projects,
  isSuperAdmin,
}: {
  infrastructures: MasterInfraItem[];
  projects: Array<{ id: string; name: string }>;
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    projectIds: [] as string[],
    type: "DOMAIN",
    provider: "Cloudflare",
    nameOrIp: "",
    specs: "",
    ownership: "AGENCY",
    autoRenew: false,
    panelUrl: "",
    username: "",
    secret: "",
    expiredAt: "",
  });

  function openCreate() {
    setEditingId(null);
    setForm({
      projectIds: [],
      type: "DOMAIN",
      provider: "Cloudflare",
      nameOrIp: "",
      specs: "",
      ownership: "AGENCY",
      autoRenew: false,
      panelUrl: "",
      username: "",
      secret: "",
      expiredAt: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
    });
    setModalOpen(true);
  }

  function openEdit(inf: MasterInfraItem) {
    setEditingId(inf.id);
    setForm({
      projectIds: inf.linkedProjects.map((p) => p.id),
      type: inf.type,
      provider: inf.provider,
      nameOrIp: inf.nameOrIp,
      specs: inf.specs || "",
      ownership: inf.ownership,
      autoRenew: inf.autoRenew,
      panelUrl: inf.panelUrl || "",
      username: inf.username || "",
      secret: "",
      expiredAt: inf.expiredAt ? inf.expiredAt.slice(0, 10) : "",
    });
    setModalOpen(true);
  }

  function toggleProjectLink(pid: string) {
    setForm((prev) => ({
      ...prev,
      projectIds: prev.projectIds.includes(pid)
        ? prev.projectIds.filter((id) => id !== pid)
        : [...prev.projectIds, pid],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId
        ? `/api/infrastructures/${editingId}`
        : "/api/infrastructures";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setModalOpen(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(inf: MasterInfraItem) {
    if (!window.confirm(`Delete master node "${inf.nameOrIp}"?`)) return;
    const res = await fetch(`/api/infrastructures/${inf.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            Master Infrastructure &amp; Domains
          </h1>
          <p className="text-[13px] text-on-surface-variant mt-1">
            Master inventory of domains, VPS/hosting nodes, credentials, and expiry alerts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-on-surface-variant">
            {infrastructures.length} Total Nodes
          </span>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary hover:bg-electric-indigo text-[13px] font-medium"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: "18px" }}
              >
                add
              </span>
              <span>Add Domain / Server</span>
            </button>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto bg-surface-container border border-outline-variant rounded-md">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low">
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Type
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Domain / IP
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Provider &amp; Specs
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Assigned Project
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Expires
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Ownership
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {infrastructures.map((inf) => {
              const badgeClass =
                inf.daysLeft <= 5
                  ? "bg-rose-container text-on-rose-container border-rose-accent/30"
                  : inf.daysLeft <= 30
                  ? "bg-amber-container text-on-amber-container border-amber-accent/30"
                  : "bg-emerald-container text-on-emerald-container border-emerald-accent/30";
              return (
                <tr key={inf.id} className="hover:bg-surface-container-high/40">
                  <td className="px-5 py-4">
                    <span className="font-mono text-xs px-2 py-0.5 rounded-sm bg-surface-container-highest text-on-surface">
                      {inf.type}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-on-surface">
                    {inf.nameOrIp}
                  </td>
                  <td className="px-5 py-4">
                    <div className="text-sm text-on-surface">{inf.provider}</div>
                    {inf.specs && (
                      <div className="text-xs text-on-surface-variant">
                        {inf.specs}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4 text-sm">
                    {inf.linkedProjects.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {inf.linkedProjects.map((p) => (
                          <Link
                            key={p.id}
                            href={`/projects/${p.id}/infrastructure`}
                            className="text-xs px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container hover:underline"
                          >
                            {p.name}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-on-surface-variant italic">
                        Unassigned (Master)
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-mono text-xs text-on-surface">
                      {new Date(inf.expiredAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "2-digit",
                        year: "numeric",
                      })}
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 mt-1 rounded-sm border text-[11px] font-medium ${badgeClass}`}
                    >
                      {inf.daysLeft > 0 ? `${inf.daysLeft} days left` : "Expired"}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-on-surface-variant">
                    {inf.ownership} {inf.autoRenew ? "· Auto" : ""}
                  </td>
                  <td className="px-5 py-4 text-right">
                    {isSuperAdmin && (
                      <div className="inline-flex items-center gap-1.5">
                        <RenewInfraButton
                          id={inf.id}
                          currentExpiredAt={inf.expiredAt}
                          primary={inf.daysLeft <= 5}
                        />
                        <button
                          type="button"
                          onClick={() => openEdit(inf)}
                          title="Edit"
                          className="w-8 h-8 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:border-electric-indigo flex items-center justify-center"
                        >
                          <span
                            className="material-symbols-outlined"
                            style={{ fontSize: "15px" }}
                          >
                            edit
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(inf)}
                          title="Delete"
                          className="w-8 h-8 rounded bg-rose-container/60 border border-rose-accent/30 text-on-rose-container hover:bg-rose-container flex items-center justify-center"
                        >
                          <span
                            className="material-symbols-outlined"
                            style={{ fontSize: "15px" }}
                          >
                            delete
                          </span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              {editingId
                ? "Edit Infrastructure Node"
                : "Add Master Infrastructure Node"}
            </h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                >
                  <option value="DOMAIN">Domain</option>
                  <option value="HOSTING">Hosting / VPS</option>
                </select>
                <select
                  value={form.ownership}
                  onChange={(e) =>
                    setForm({ ...form, ownership: e.target.value })
                  }
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                >
                  <option value="AGENCY">Agency Owned</option>
                  <option value="CLIENT">Client Owned</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-on-surface-variant">
                  Assign to Projects (1 node can be shared by multiple projects)
                </label>
                <div className="max-h-32 overflow-y-auto p-2.5 rounded bg-surface-container-lowest border border-outline-variant flex flex-col gap-1.5">
                  {projects.map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-2 text-xs text-on-surface cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={form.projectIds.includes(p.id)}
                        onChange={() => toggleProjectLink(p.id)}
                      />
                      <span>{p.name}</span>
                    </label>
                  ))}
                  {projects.length === 0 && (
                    <span className="text-xs text-on-surface-variant">
                      No projects yet.
                    </span>
                  )}
                </div>
              </div>

              <input
                required
                placeholder="Provider (Cloudflare, DigitalOcean, Niagahoster...)"
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <input
                required
                placeholder="Domain Name or IP Address"
                value={form.nameOrIp}
                onChange={(e) => setForm({ ...form, nameOrIp: e.target.value })}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
              />
              <input
                placeholder="Specs (e.g. 2 vCPU / 4GB RAM)"
                value={form.specs}
                onChange={(e) => setForm({ ...form, specs: e.target.value })}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <input
                placeholder="Panel URL"
                value={form.panelUrl}
                onChange={(e) => setForm({ ...form, panelUrl: e.target.value })}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Username"
                  value={form.username}
                  onChange={(e) =>
                    setForm({ ...form, username: e.target.value })
                  }
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                />
                <input
                  type="password"
                  placeholder={
                    editingId ? "New Password (optional)" : "Password / Secret"
                  }
                  value={form.secret}
                  onChange={(e) => setForm({ ...form, secret: e.target.value })}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
                <input
                  type="date"
                  required
                  value={form.expiredAt}
                  onChange={(e) =>
                    setForm({ ...form, expiredAt: e.target.value })
                  }
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                />
                <label className="flex items-center gap-2 text-xs text-on-surface">
                  <input
                    type="checkbox"
                    checked={form.autoRenew}
                    onChange={(e) =>
                      setForm({ ...form, autoRenew: e.target.checked })
                    }
                  />
                  <span>Auto-Renew Enabled</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded bg-surface-container-high text-sm text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-medium"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Node"
                    : "Save Node"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
