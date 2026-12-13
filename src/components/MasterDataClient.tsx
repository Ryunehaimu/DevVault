"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface MasterOptionItem {
  id: string;
  group: string;
  label: string;
  value: string;
  orderIdx: number;
}

function GroupCard({
  title,
  subtitle,
  group,
  items,
  onCreated,
  onUpdated,
  onDeleted,
}: {
  title: string;
  subtitle: string;
  group: "PROJECT_CATEGORY" | "DOC_CATEGORY";
  items: MasterOptionItem[];
  onCreated: (item: MasterOptionItem) => void;
  onUpdated: (item: MasterOptionItem) => void;
  onDeleted: (id: string) => void;
}) {
  const [newLabel, setNewLabel] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/master-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          group,
          label: newLabel.trim(),
          orderIdx: items.length + 1,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        onCreated(created);
        setNewLabel("");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdit(id: string) {
    if (!editLabel.trim()) return;
    const res = await fetch(`/api/master-options/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: editLabel.trim() }),
    });
    if (res.ok) {
      const updated = await res.json();
      onUpdated(updated);
      setEditingId(null);
    }
  }

  async function handleDelete(item: MasterOptionItem) {
    if (!window.confirm(`Delete "${item.label}"?`)) return;
    const res = await fetch(`/api/master-options/${item.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onDeleted(item.id);
    }
  }

  return (
    <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4">
      <header className="pb-3 border-b border-outline-variant">
        <h2 className="font-headline text-lg font-semibold text-on-surface">
          {title}
        </h2>
        <p className="text-[13px] text-on-surface-variant">{subtitle}</p>
      </header>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          required
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Add new option label..."
          className="flex-1 h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-electric-indigo"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-4 h-9 rounded bg-primary text-on-primary text-xs font-medium hover:bg-electric-indigo disabled:opacity-60"
        >
          Add
        </button>
      </form>

      <div className="flex flex-col divide-y divide-outline-variant">
        {items.map((item) => (
          <div
            key={item.id}
            className="py-2.5 flex items-center justify-between gap-2"
          >
            {editingId === item.id ? (
              <div className="flex items-center gap-2 flex-1">
                <input
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  className="flex-1 h-8 px-2.5 rounded bg-surface-container-lowest border border-electric-indigo text-sm text-on-surface"
                />
                <button
                  type="button"
                  onClick={() => handleSaveEdit(item.id)}
                  className="px-2.5 h-8 rounded bg-primary text-on-primary text-xs"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="px-2.5 h-8 rounded bg-surface-container-high text-xs text-on-surface"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm text-on-surface font-medium truncate">
                    {item.label}
                  </span>
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm bg-surface-container-low border border-outline-variant text-on-surface-variant">
                    {item.value}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditLabel(item.label);
                    }}
                    className="w-7 h-7 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center"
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
                    onClick={() => handleDelete(item)}
                    className="w-7 h-7 rounded bg-rose-container/50 border border-rose-accent/30 text-on-rose-container hover:bg-rose-container flex items-center justify-center"
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: "14px" }}
                    >
                      delete
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </article>
  );
}

export function MasterDataClient({
  initialOptions,
}: {
  initialOptions: MasterOptionItem[];
}) {
  const router = useRouter();
  const [options, setOptions] = useState<MasterOptionItem[]>(initialOptions);

  const projectCategories = options.filter(
    (o) => o.group === "PROJECT_CATEGORY"
  );
  const docCategories = options.filter((o) => o.group === "DOC_CATEGORY");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      <GroupCard
        title="Project Categories"
        subtitle="Dropdown options used in Create Project & Edit Project."
        group="PROJECT_CATEGORY"
        items={projectCategories}
        onCreated={(item) => {
          setOptions((prev) => [...prev, item]);
          router.refresh();
        }}
        onUpdated={(item) => {
          setOptions((prev) => prev.map((o) => (o.id === item.id ? item : o)));
          router.refresh();
        }}
        onDeleted={(id) => {
          setOptions((prev) => prev.filter((o) => o.id !== id));
          router.refresh();
        }}
      />

      <GroupCard
        title="Documentation Categories"
        subtitle="Dropdown & sidebar group options used in Project Documentation."
        group="DOC_CATEGORY"
        items={docCategories}
        onCreated={(item) => {
          setOptions((prev) => [...prev, item]);
          router.refresh();
        }}
        onUpdated={(item) => {
          setOptions((prev) => prev.map((o) => (o.id === item.id ? item : o)));
          router.refresh();
        }}
        onDeleted={(id) => {
          setOptions((prev) => prev.filter((o) => o.id !== id));
          router.refresh();
        }}
      />
    </div>
  );
}
