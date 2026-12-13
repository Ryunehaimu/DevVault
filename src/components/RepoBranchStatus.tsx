"use client";

import { useEffect, useState } from "react";

interface CommitInfo {
  provider: string;
  repo: string;
  branch: string;
  sha: string;
  message: string;
  author: string;
  date: string | null;
  url: string | null;
}

export function RepoBranchStatus({
  projectId,
  repoUrl,
}: {
  projectId: string;
  repoUrl: string | null;
}) {
  const [branch, setBranch] = useState("main");
  const [commit, setCommit] = useState<CommitInfo | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function fetchBranch(targetBranch: string) {
    if (!repoUrl) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/projects/${projectId}/repo?branch=${encodeURIComponent(
          targetBranch.trim() || "main"
        )}`
      );
      const data = await res.json();
      if (!res.ok) {
        setCommit(null);
        setError(data.error || "Unable to fetch branch");
      } else {
        setCommit(data);
      }
    } catch {
      setError("Network error fetching repository");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (repoUrl) {
      fetchBranch("main");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, repoUrl]);

  if (!repoUrl) {
    return (
      <div className="bg-surface-container border border-outline-variant rounded-md p-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-on-surface-variant text-sm">
          <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
            source
          </span>
          <span>No repository URL configured for this project.</span>
        </div>
      </div>
    );
  }

  return (
    <article className="bg-surface-container border border-outline-variant rounded-md p-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-outline-variant">
        <div className="flex items-center gap-2">
          <span
            className="material-symbols-outlined text-electric-indigo"
            style={{ fontSize: "20px" }}
          >
            commit
          </span>
          <div>
            <h2 className="font-headline text-base font-semibold text-on-surface">
              Repository Branch Status
            </h2>
            <p className="font-mono text-[11px] text-on-surface-variant">
              {repoUrl}
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchBranch(branch);
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="main"
            aria-label="Search branch"
            className="h-8 px-2.5 w-32 rounded bg-surface-container-lowest border border-outline-variant font-mono text-xs text-on-surface focus:outline-none focus:border-electric-indigo"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-8 px-3 rounded bg-primary text-on-primary hover:bg-electric-indigo text-xs font-medium inline-flex items-center gap-1 disabled:opacity-60"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "14px" }}>
              search
            </span>
            <span>{loading ? "..." : "Check"}</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="p-3 rounded bg-surface-container-low border border-outline-variant text-xs text-on-amber-container">
          {error}
        </div>
      )}

      {commit && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
            <span className="text-[11px] text-on-surface-variant block mb-1">
              Last Update ({commit.branch})
            </span>
            <span className="font-mono text-on-surface">
              {commit.date
                ? new Date(commit.date).toLocaleString("en-US", {
                    month: "short",
                    day: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "—"}
            </span>
          </div>

          <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
            <span className="text-[11px] text-on-surface-variant block mb-1">
              Commit Comment
            </span>
            <span className="text-on-surface font-medium line-clamp-2">
              {commit.message}
            </span>
          </div>

          <div className="p-3 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] text-on-surface-variant block mb-1">
                By
              </span>
              <span className="font-mono text-on-emerald-container">
                {commit.author}
              </span>
              <span className="font-mono text-on-surface-variant ml-2">
                ({commit.sha})
              </span>
            </div>
            {commit.url && (
              <a
                href={commit.url}
                target="_blank"
                rel="noreferrer"
                className="text-on-primary-container hover:underline shrink-0"
              >
                View
              </a>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
