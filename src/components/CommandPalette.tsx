"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface SearchResults {
  projects: Array<{
    id: string;
    name: string;
    status: string;
    client: { companyName: string };
  }>;
  clients: Array<{
    id: string;
    companyName: string;
    picName: string;
    email: string;
  }>;
  infrastructures: Array<{
    id: string;
    type: string;
    nameOrIp: string;
    provider: string;
    project: { id: string; name: string } | null;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    termLabel: string;
    status: string;
    project: { id: string; name: string };
  }>;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok && active) {
          const data = await res.json();
          setResults(data);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query]);

  if (!open) return null;

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-surface-container border border-outline-variant rounded-md shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-outline-variant bg-surface-container-low">
          <span
            className="material-symbols-outlined text-electric-indigo"
            style={{ fontSize: "20px" }}
          >
            search
          </span>
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, domains, servers, clients, or invoices..."
            className="flex-1 bg-transparent text-on-surface placeholder:text-on-surface-variant text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded-sm bg-surface-container-highest border border-outline-variant font-mono text-xs text-on-surface-variant hover:text-on-surface"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-3 flex flex-col gap-4">
          {loading && !results && (
            <p className="text-xs text-on-surface-variant px-2 py-4 text-center">
              Searching vault...
            </p>
          )}

          {results && results.projects.length > 0 && (
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant px-2 mb-1">
                Projects
              </div>
              <div className="flex flex-col gap-1">
                {results.projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => navigate(`/projects/${p.id}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-surface-container-high text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="material-symbols-outlined text-electric-indigo"
                        style={{ fontSize: "18px" }}
                      >
                        folder_code
                      </span>
                      <span className="text-sm font-medium text-on-surface truncate">
                        {p.name}
                      </span>
                      <span className="text-xs text-on-surface-variant truncate">
                        {p.client.companyName}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-container-highest text-on-surface">
                      {p.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.infrastructures.length > 0 && (
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant px-2 mb-1">
                Domains &amp; Servers
              </div>
              <div className="flex flex-col gap-1">
                {results.infrastructures.map((inf) => (
                  <button
                    key={inf.id}
                    type="button"
                    onClick={() =>
                      navigate(
                        inf.project
                          ? `/projects/${inf.project.id}/infrastructure`
                          : "/infrastructure"
                      )
                    }
                    className="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-surface-container-high text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="material-symbols-outlined text-amber-accent"
                        style={{ fontSize: "18px" }}
                      >
                        {inf.type === "DOMAIN" ? "language" : "dns"}
                      </span>
                      <span className="font-mono text-xs text-on-surface truncate">
                        {inf.nameOrIp}
                      </span>
                      <span className="text-xs text-on-surface-variant truncate">
                        {inf.provider}
                      </span>
                    </div>
                    <span className="text-xs text-on-primary-container">
                      {inf.project?.name || "Master Inventory"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.invoices.length > 0 && (
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant px-2 mb-1">
                Invoices
              </div>
              <div className="flex flex-col gap-1">
                {results.invoices.map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => navigate(`/projects/${inv.project.id}/legal`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-surface-container-high text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="material-symbols-outlined text-emerald-accent"
                        style={{ fontSize: "18px" }}
                      >
                        receipt_long
                      </span>
                      <span className="font-mono text-xs text-on-surface">
                        {inv.invoiceNumber}
                      </span>
                      <span className="text-xs text-on-surface-variant truncate">
                        {inv.project.name} — {inv.termLabel}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-container-highest text-on-surface">
                      {inv.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.clients.length > 0 && (
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant px-2 mb-1">
                Clients
              </div>
              <div className="flex flex-col gap-1">
                {results.clients.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate("/clients")}
                    className="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-surface-container-high text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="material-symbols-outlined text-on-surface-variant"
                        style={{ fontSize: "18px" }}
                      >
                        group
                      </span>
                      <span className="text-sm text-on-surface">
                        {c.companyName}
                      </span>
                      <span className="text-xs text-on-surface-variant">
                        PIC: {c.picName}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results &&
            results.projects.length === 0 &&
            results.clients.length === 0 &&
            results.infrastructures.length === 0 &&
            results.invoices.length === 0 && (
              <p className="text-sm text-on-surface-variant text-center py-6">
                No matching records found for &ldquo;{query}&rdquo;.
              </p>
            )}
        </div>
      </div>
    </div>
  );
}
