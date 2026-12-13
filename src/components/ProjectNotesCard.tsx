"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ProjectNotesCard({
  projectId,
  initialNotes,
  canEdit,
}: {
  projectId: string;
  initialNotes: string | null;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes || "");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notes.trim() || null }),
      });
      if (res.ok) {
        setEditing(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="material-symbols-outlined text-amber-accent"
            style={{ fontSize: "18px" }}
          >
            sticky_note_2
          </span>
          <h2 className="font-headline text-lg font-semibold text-on-surface">
            Project Notes
          </h2>
        </div>
        {canEdit && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface hover:border-electric-indigo"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "14px" }}>
              edit
            </span>
            <span>Edit Note</span>
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="flex flex-col gap-2">
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write internal project notes, important reminders, or client requests..."
            className="p-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-electric-indigo"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setNotes(initialNotes || "");
                setEditing(false);
              }}
              className="px-3 py-1.5 rounded bg-surface-container-high text-xs text-on-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-3 py-1.5 rounded bg-primary text-on-primary text-xs font-medium hover:bg-electric-indigo disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Note"}
            </button>
          </div>
        </form>
      ) : notes ? (
        <p className="text-sm text-on-surface-variant whitespace-pre-line leading-relaxed">
          {notes}
        </p>
      ) : (
        <p className="text-xs text-on-surface-variant italic">
          No project notes yet.
        </p>
      )}
    </article>
  );
}
