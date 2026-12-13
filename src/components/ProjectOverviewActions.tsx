"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ProjectOverviewActions({
  project,
  categories,
  canEdit,
  canDelete,
}: {
  project: {
    id: string;
    name: string;
    description: string;
    category: string;
    status: string;
    techStack: string[];
    prodUrl: string | null;
    stagingUrl: string | null;
    repoUrl: string | null;
    figmaUrl: string | null;
    deadline: string | null;
  };
  categories?: Array<{ value: string; label: string }>;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [category, setCategory] = useState(project.category);
  const [status, setStatus] = useState(project.status);
  const [techStackText, setTechStackText] = useState(project.techStack.join(", "));
  const [prodUrl, setProdUrl] = useState(project.prodUrl || "");
  const [stagingUrl, setStagingUrl] = useState(project.stagingUrl || "");
  const [repoUrl, setRepoUrl] = useState(project.repoUrl || "");
  const [figmaUrl, setFigmaUrl] = useState(project.figmaUrl || "");
  const [deadline, setDeadline] = useState(
    project.deadline ? project.deadline.slice(0, 10) : ""
  );

  if (!canEdit && !canDelete) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const stack = techStackText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          category,
          status,
          techStackJson: stack,
          prodUrl: prodUrl || null,
          stagingUrl: stagingUrl || null,
          repoUrl: repoUrl || null,
          figmaUrl: figmaUrl || null,
          deadline: deadline || undefined,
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

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete project "${project.name}" and all its tasks, docs, infrastructure, and invoices?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.push("/projects");
      router.refresh();
    }
  }

  return (
    <>
      <div className="flex items-center gap-2">
        {canEdit && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface hover:border-electric-indigo"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "15px" }}>
              edit
            </span>
            <span>Edit Project</span>
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-rose-container/70 border border-rose-accent/30 text-xs font-medium text-on-rose-container hover:bg-rose-container"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "15px" }}>
              delete
            </span>
            <span>Delete</span>
          </button>
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Edit Project
            </h2>
            <form onSubmit={handleSave} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface-variant">Project Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-on-surface-variant">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  >
                    {(categories && categories.length > 0
                      ? categories
                      : [
                          { value: "E_COMMERCE", label: "E-Commerce" },
                          { value: "CUSTOM_WEB_APP", label: "Custom Web App" },
                          { value: "MOBILE_APP", label: "Mobile App" },
                          { value: "COMPANY_PROFILE", label: "Company Profile" },
                          { value: "LANDING_PAGE", label: "Landing Page" },
                        ]
                    ).map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-on-surface-variant">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  >
                    <option value="LEAD">Lead / Penawaran</option>
                    <option value="ON_PROGRESS">On Progress</option>
                    <option value="MAINTENANCE">Maintenance</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="ON_HOLD">On Hold</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-on-surface-variant">
                    Tech Stack (comma separated)
                  </label>
                  <input
                    value={techStackText}
                    onChange={(e) => setTechStackText(e.target.value)}
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-on-surface-variant">Deadline</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Production URL"
                  value={prodUrl}
                  onChange={(e) => setProdUrl(e.target.value)}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                />
                <input
                  placeholder="Staging URL"
                  value={stagingUrl}
                  onChange={(e) => setStagingUrl(e.target.value)}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Repository URL"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                />
                <input
                  placeholder="Figma URL"
                  value={figmaUrl}
                  onChange={(e) => setFigmaUrl(e.target.value)}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="p-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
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
                  {saving ? "Saving..." : "Update Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
