"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "COLLABORATOR" | "CLIENT";
  avatarInitials: string;
  canAccessVault?: boolean;
  clientId: string | null;
  client: { id: string; companyName: string } | null;
  projectIds?: string[];
  projectMembers?: Array<{ projectId: string }>;
  createdAt: string;
}

export interface ClientRef {
  id: string;
  companyName: string;
}

export interface ProjectRef {
  id: string;
  name: string;
}

export function UsersManager({
  initialUsers,
  clients,
  projects = [],
  currentUserId,
}: {
  initialUsers: ManagedUser[];
  clients: ClientRef[];
  projects?: ProjectRef[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [users, setUsers] = useState<ManagedUser[]>(initialUsers);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<ManagedUser["role"]>("COLLABORATOR");
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [canAccessVault, setCanAccessVault] = useState(false);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditingId(null);
    setName("");
    setEmail("");
    setPassword("");
    setRole("COLLABORATOR");
    setClientId(clients[0]?.id || "");
    setCanAccessVault(false);
    setSelectedProjectIds([]);
    setError("");
    setModalOpen(true);
  }

  function openEdit(u: ManagedUser) {
    setEditingId(u.id);
    setName(u.name);
    setEmail(u.email);
    setPassword("");
    setRole(u.role);
    setClientId(u.clientId || clients[0]?.id || "");
    setCanAccessVault(Boolean(u.canAccessVault));
    const existingIds =
      u.projectIds || u.projectMembers?.map((m) => m.projectId) || [];
    setSelectedProjectIds(existingIds);
    setError("");
    setModalOpen(true);
  }

  function toggleProjectAccess(pid: string) {
    setSelectedProjectIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const url = editingId ? `/api/users/${editingId}` : "/api/users";
      const method = editingId ? "PATCH" : "POST";
      const payload: Record<string, unknown> = {
        name,
        email,
        role,
        canAccessVault: role === "COLLABORATOR" ? canAccessVault : role === "SUPER_ADMIN",
        clientId: role === "CLIENT" ? clientId : null,
        projectIds: role === "COLLABORATOR" ? selectedProjectIds : [],
      };
      if (password) payload.password = password;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to save user");
        return;
      }

      if (editingId) {
        setUsers((prev) => prev.map((u) => (u.id === editingId ? data : u)));
      } else {
        setUsers((prev) => [...prev, data]);
      }
      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(u: ManagedUser) {
    if (!window.confirm(`Delete user "${u.name}" (${u.email})?`)) return;
    const res = await fetch(`/api/users/${u.id}`, { method: "DELETE" });
    if (res.ok) {
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
      router.refresh();
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            Manage Users
          </h1>
          <p className="text-[13px] text-on-surface-variant mt-1">
            Create and manage Super Admin, Collaborator, and Client Portal login accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary hover:bg-electric-indigo text-[13px] font-medium"
        >
          <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
            person_add
          </span>
          <span>Add User</span>
        </button>
      </div>

      <div className="w-full overflow-x-auto bg-surface-container border border-outline-variant rounded-md">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low">
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                User
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Username / Email
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Role
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Client Scope
              </th>
              <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {users.map((u) => {
              const roleBadge =
                u.role === "SUPER_ADMIN"
                  ? "bg-primary-container text-on-primary-container border-electric-indigo/30"
                  : u.role === "CLIENT"
                  ? "bg-emerald-container text-on-emerald-container border-emerald-accent/30"
                  : "bg-surface-container-highest text-on-surface border-outline-variant";
              return (
                <tr key={u.id} className="hover:bg-surface-container-high/40">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-[11px] font-medium shrink-0">
                        {u.avatarInitials}
                      </div>
                      <span className="text-sm font-medium text-on-surface">
                        {u.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-on-surface">
                    {u.email}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-sm border text-[11px] font-medium ${roleBadge}`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-on-surface-variant">
                    {u.role === "CLIENT" ? (
                      u.client?.companyName || "Unassigned"
                    ) : u.role === "COLLABORATOR" ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>
                          {(
                            u.projectIds ||
                            u.projectMembers?.map((m) => m.projectId) ||
                            []
                          ).length}{" "}
                          Projects
                        </span>
                        {u.canAccessVault && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-amber-container text-on-amber-container border border-amber-accent/30">
                            Vault Access
                          </span>
                        )}
                      </div>
                    ) : (
                      "All Agency Projects & Vault"
                    )}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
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
                      {u.id !== currentUserId && (
                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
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
            className="w-full max-w-md bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              {editingId ? "Edit User" : "Add New User"}
            </h2>
            {error && (
              <div className="p-2.5 rounded bg-rose-container border border-rose-accent/30 text-xs text-on-rose-container">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface-variant">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rina Kusuma"
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface-variant">
                  Username / Email
                </label>
                <input
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. rina or rina@devvault.studio"
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface-variant">
                  {editingId
                    ? "New Password (leave blank to keep current)"
                    : "Password"}
                </label>
                <input
                  required={!editingId}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface-variant">Role</label>
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as ManagedUser["role"])
                  }
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                >
                  <option value="SUPER_ADMIN">SUPER_ADMIN (Full Access)</option>
                  <option value="COLLABORATOR">
                    COLLABORATOR (No Secrets / Billing)
                  </option>
                  <option value="CLIENT">CLIENT (Client Portal View Only)</option>
                </select>
              </div>
              {role === "CLIENT" && (
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-on-surface-variant">
                    Assign to Client
                  </label>
                  <select
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {role === "COLLABORATOR" && (
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2 p-2.5 rounded bg-surface-container-lowest border border-outline-variant text-xs text-on-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={canAccessVault}
                      onChange={(e) => setCanAccessVault(e.target.checked)}
                    />
                    <span>
                      Grant Encrypted Technical Vault Access (.env &amp; Secrets on granted projects)
                    </span>
                  </label>
                  <label className="text-xs text-on-surface-variant">
                    Granted Projects (unselected projects are Read-Only &amp; Masked)
                  </label>
                  <div className="max-h-36 overflow-y-auto p-2.5 rounded bg-surface-container-lowest border border-outline-variant flex flex-col gap-1.5">
                    {projects.map((p) => (
                      <label
                        key={p.id}
                        className="flex items-center gap-2 text-xs text-on-surface cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedProjectIds.includes(p.id)}
                          onChange={() => toggleProjectAccess(p.id)}
                        />
                        <span>{p.name}</span>
                      </label>
                    ))}
                    {projects.length === 0 && (
                      <span className="text-xs text-on-surface-variant">
                        No projects available yet.
                      </span>
                    )}
                  </div>
                </div>
              )}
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
                    ? "Update User"
                    : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
