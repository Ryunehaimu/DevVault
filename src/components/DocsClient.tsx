"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface DocItem {
  id: string;
  category: string;
  title: string;
  contentMarkdown: string;
  filePath: string | null;
  isClientVisible: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface CategoryOption {
  value: string;
  label: string;
}

function normalizeFileUrl(url: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("/uploads/")) {
    return "/api" + url;
  }
  return url;
}

export function DocsClient({
  projectId,
  techStack,
  initialDocs,
  categories = [
    { value: "ARCHITECTURE", label: "Architecture & ERD" },
    { value: "DEPLOYMENT", label: "Deployment Guide" },
    { value: "USER_MANUAL", label: "Client User Manual" },
    { value: "CHANGELOG", label: "Changelog" },
  ],
  canEdit,
}: {
  projectId: string;
  techStack: string[];
  initialDocs: DocItem[];
  categories?: CategoryOption[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [docs, setDocs] = useState<DocItem[]>(initialDocs);
  const [selectedId, setSelectedId] = useState<string>(
    initialDocs[0]?.id || ""
  );
  const [search, setSearch] = useState("");
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<string>(
    categories[0]?.value || "DEPLOYMENT"
  );
  const [newNotes, setNewNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const filteredDocs = docs.filter(
    (d) =>
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      (d.filePath || "").toLowerCase().includes(search.toLowerCase())
  );

  const activeDoc =
    filteredDocs.find((d) => d.id === selectedId) ||
    docs.find((d) => d.id === selectedId) ||
    filteredDocs[0] ||
    docs[0];

  async function toggleClientVisible() {
    if (!activeDoc || !canEdit) return;
    const nextVal = !activeDoc.isClientVisible;
    setDocs((prev) =>
      prev.map((d) =>
        d.id === activeDoc.id ? { ...d, isClientVisible: nextVal } : d
      )
    );
    await fetch(`/api/documents/${activeDoc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isClientVisible: nextVal }),
    });
    router.refresh();
  }

  async function handleUploadDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      if (!upRes.ok) return;
      const upData = await upRes.json();

      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          category: newCategory,
          title: newTitle || selectedFile.name,
          contentMarkdown: newNotes,
          filePath: upData.filePath,
          isClientVisible: newCategory === "USER_MANUAL",
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setDocs((prev) => [...prev, created]);
        setSelectedId(created.id);
        setUploadModalOpen(false);
        setNewTitle("");
        setNewNotes("");
        setSelectedFile(null);
        router.refresh();
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleReplaceFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeDoc) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      if (!upRes.ok) return;
      const upData = await upRes.json();

      const res = await fetch(`/api/documents/${activeDoc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: upData.filePath }),
      });
      if (res.ok) {
        const updated = await res.json();
        setDocs((prev) =>
          prev.map((d) =>
            d.id === activeDoc.id
              ? { ...d, filePath: updated.filePath, updatedAt: updated.updatedAt }
              : d
          )
        );
        router.refresh();
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteDoc(docId: string) {
    if (!window.confirm("Delete this documentation file?")) return;
    const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
    if (res.ok) {
      const remaining = docs.filter((d) => d.id !== docId);
      setDocs(remaining);
      setSelectedId(remaining[0]?.id || "");
      router.refresh();
    }
  }

  const fileUrl = normalizeFileUrl(activeDoc?.filePath || null);
  const isPdf = fileUrl?.toLowerCase().endsWith(".pdf");
  const isImage = /\.(png|jpe?g|gif|webp|svg)$/i.test(fileUrl || "");
  const getCategoryLabel = (val: string) =>
    categories.find((c) => c.value === val)?.label || val;

  return (
    <>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: File Tree & Search */}
        <aside className="lg:col-span-3 bg-surface-container border border-outline-variant rounded-md p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
              Doc Files
            </span>
            {canEdit && (
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-on-primary hover:bg-electric-indigo text-[11px] font-medium"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "14px" }}
                >
                  upload_file
                </span>
                <span>Upload File</span>
              </button>
            )}
          </div>

          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined text-on-surface-variant absolute left-2.5 pointer-events-none"
              style={{ fontSize: "15px" }}
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search docs..."
              className="w-full h-8 pl-8 pr-2.5 rounded bg-surface-container-lowest border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-electric-indigo"
            />
          </div>

          <div className="flex flex-col gap-4">
            {categories.map((cat) => {
              const catDocs = filteredDocs.filter((d) => d.category === cat.value);
              if (catDocs.length === 0) return null;
              return (
                <div key={cat.value} className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-on-surface-variant px-1">
                    {cat.label}
                  </span>
                  {catDocs.map((doc) => {
                    const isSelected = activeDoc?.id === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setSelectedId(doc.id)}
                        className={`text-left px-2.5 py-1.5 rounded text-[13px] transition-colors flex items-center justify-between gap-1.5 ${
                          isSelected
                            ? "bg-primary-container text-on-primary-container font-medium"
                            : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                        }`}
                      >
                        <span className="truncate">{doc.title}</span>
                        {doc.filePath && (
                          <span
                            className="material-symbols-outlined shrink-0 opacity-75"
                            style={{ fontSize: "14px" }}
                          >
                            attach_file
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Pane: Uploaded File Viewer & Download */}
        <article className="lg:col-span-6 bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-5">
          {!activeDoc ? (
            <div className="text-center py-12 flex flex-col items-center gap-3">
              <span
                className="material-symbols-outlined text-on-surface-variant"
                style={{ fontSize: "36px" }}
              >
                upload_file
              </span>
              <p className="text-sm text-on-surface-variant">
                No documentation files uploaded yet.
              </p>
            </div>
          ) : (
            <>
              <header className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-outline-variant">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-on-primary-container">
                    {getCategoryLabel(activeDoc.category)}
                  </span>
                  <h2 className="font-headline text-xl font-semibold text-on-surface">
                    {activeDoc.title}
                  </h2>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface hover:border-electric-indigo">
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: "15px" }}
                      >
                        upload
                      </span>
                      <span>{uploading ? "Uploading..." : "Replace File"}</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={handleReplaceFile}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDeleteDoc(activeDoc.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-rose-container/60 border border-rose-accent/30 text-xs font-medium text-on-rose-container hover:bg-rose-container"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: "15px" }}
                      >
                        delete
                      </span>
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </header>

              {activeDoc.contentMarkdown && (
                <p className="text-sm text-on-surface-variant whitespace-pre-line">
                  {activeDoc.contentMarkdown}
                </p>
              )}

              {fileUrl ? (
                <div className="flex flex-col gap-3">
                  <div className="p-4 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="material-symbols-outlined text-electric-indigo"
                        style={{ fontSize: "24px" }}
                      >
                        description
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono text-xs text-on-surface truncate">
                          {fileUrl.split("/").pop()}
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          Uploaded documentation attachment
                        </p>
                      </div>
                    </div>
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      download
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-electric-indigo text-xs font-medium shrink-0"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: "15px" }}
                      >
                        download
                      </span>
                      <span>Download</span>
                    </a>
                  </div>

                  {isPdf && (
                    <iframe
                      src={fileUrl}
                      title={activeDoc.title}
                      className="w-full h-[500px] rounded border border-outline-variant bg-white"
                    />
                  )}
                  {isImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={fileUrl}
                      alt={activeDoc.title}
                      className="w-full max-h-[500px] object-contain rounded border border-outline-variant bg-surface-container-lowest"
                    />
                  )}
                </div>
              ) : (
                <div className="p-6 rounded bg-surface-container-low border border-dashed border-outline-variant text-center text-xs text-on-surface-variant">
                  No file attached yet. Click &ldquo;Replace File&rdquo; or &ldquo;Upload File&rdquo; to attach a PDF, DOCX, Markdown, or image.
                </div>
              )}
            </>
          )}
        </article>

        {/* Right Pane: Metadata Sidebar */}
        <aside className="lg:col-span-3 bg-surface-container border border-outline-variant rounded-md p-4 flex flex-col gap-4">
          {activeDoc && (
            <>
              <div className="p-2.5 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-on-surface">
                    Share to Client Portal
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    {activeDoc.isClientVisible
                      ? "Visible to client"
                      : "Internal agency only"}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  disabled={!canEdit}
                  aria-checked={activeDoc.isClientVisible}
                  onClick={toggleClientVisible}
                  className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                    activeDoc.isClientVisible
                      ? "bg-primary justify-end"
                      : "bg-surface-container-highest justify-start"
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-on-primary block" />
                </button>
              </div>

              <div className="flex flex-col gap-1 pt-2 border-t border-outline-variant">
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Last Updated
                </span>
                <span className="font-mono text-xs text-on-surface">
                  {new Date(activeDoc.updatedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "2-digit",
                    year: "numeric",
                  })}{" "}
                  by {activeDoc.updatedBy}
                </span>
              </div>

              <div className="flex flex-col gap-1.5 pt-2 border-t border-outline-variant">
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Tech Stack
                </span>
                <div className="flex flex-wrap gap-1">
                  {techStack.map((t) => (
                    <span
                      key={t}
                      className="font-mono text-xs px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}
        </aside>
      </section>

      {uploadModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setUploadModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Upload Documentation File
            </h2>
            <form onSubmit={handleUploadDoc} className="flex flex-col gap-3">
              <input
                required
                placeholder="Document title..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              >
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
              <input
                required
                type="file"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="text-xs text-on-surface file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-primary file:text-on-primary file:text-xs file:font-medium"
              />
              <textarea
                rows={3}
                placeholder="Short notes (optional)"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                className="p-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="px-4 py-2 rounded bg-surface-container-high text-sm text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-medium disabled:opacity-60"
                >
                  {uploading ? "Uploading..." : "Upload & Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
