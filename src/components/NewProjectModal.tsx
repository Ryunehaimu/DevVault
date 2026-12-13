"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface ClientOption {
  id: string;
  companyName: string;
}

export function NewProjectModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [categories, setCategories] = useState<
    Array<{ value: string; label: string }>
  >([
    { value: "E_COMMERCE", label: "E-Commerce" },
    { value: "CUSTOM_WEB_APP", label: "Custom Web App" },
    { value: "MOBILE_APP", label: "Mobile App" },
    { value: "COMPANY_PROFILE", label: "Company Profile" },
    { value: "LANDING_PAGE", label: "Landing Page" },
  ]);
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");
  const [category, setCategory] = useState("CUSTOM_WEB_APP");
  const [status, setStatus] = useState("ON_PROGRESS");
  const [techStack, setTechStack] = useState("Next.js, MySQL");
  const [description, setDescription] = useState("");
  const [prodUrl, setProdUrl] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [deadline, setDeadline] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/clients")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setClients(data);
          if (data.length > 0 && !clientId) {
            setClientId(data[0].id);
          }
        }
      })
      .catch(() => {});
    fetch("/api/master-options?group=PROJECT_CATEGORY")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCategories(data);
        }
      })
      .catch(() => {});
  }, [open, clientId]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !clientId) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          clientId,
          category,
          status,
          techStack,
          description,
          prodUrl: prodUrl || null,
          repoUrl: repoUrl || null,
          deadline: deadline || null,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        onClose();
        setName("");
        setDescription("");
        router.push(`/projects/${created.id}`);
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface-container border border-outline-variant rounded-md shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
          <h2 className="font-headline text-lg font-semibold text-on-surface">
            Create New Project
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-on-surface-variant">
              Project Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sistem Inventory Gudang"
              className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-electric-indigo"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-on-surface-variant">
                Client *
              </label>
              <select
                required
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-electric-indigo"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-on-surface-variant">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-electric-indigo"
              >
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-on-surface-variant">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-electric-indigo"
              >
                <option value="LEAD">Lead / Penawaran</option>
                <option value="ON_PROGRESS">On Progress</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="COMPLETED">Completed</option>
                <option value="ON_HOLD">On Hold</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-on-surface-variant">
                Target Deadline
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-electric-indigo"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-on-surface-variant">
              Tech Stack (comma separated)
            </label>
            <input
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              placeholder="Next.js, Laravel, MySQL"
              className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface focus:outline-none focus:border-electric-indigo"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-on-surface-variant">
                Production URL
              </label>
              <input
                value={prodUrl}
                onChange={(e) => setProdUrl(e.target.value)}
                placeholder="https://app.example.id"
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface focus:outline-none focus:border-electric-indigo"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-on-surface-variant">
                Repository URL
              </label>
              <input
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="devvault/project-repo"
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface focus:outline-none focus:border-electric-indigo"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-on-surface-variant">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief project scope..."
              className="p-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-electric-indigo"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded bg-surface-container-high border border-outline-variant text-sm text-on-surface hover:bg-surface-container-highest"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-medium hover:bg-electric-indigo disabled:opacity-60"
            >
              {submitting ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
