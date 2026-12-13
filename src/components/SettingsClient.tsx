"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export function SettingsClient({
  currentEmail,
  currentRole,
}: {
  currentEmail: string;
  currentRole: string;
}) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-on-surface">
            Signed in as <span className="font-mono">{currentEmail}</span>
          </p>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Active Role:{" "}
            <span className="font-mono text-on-primary-container">
              {currentRole}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="px-3 py-1.5 rounded bg-rose-container border border-rose-accent/30 text-on-rose-container text-xs font-medium hover:opacity-90"
        >
          Sign Out
        </button>
      </div>

      {currentRole === "SUPER_ADMIN" && (
        <div className="pt-3 border-t border-outline-variant flex items-center justify-between">
          <span className="text-xs text-on-surface-variant">
            Create or manage Collaborator and Client Portal accounts
          </span>
          <Link
            href="/users"
            className="px-3 py-1.5 rounded bg-primary text-on-primary text-xs font-medium hover:bg-electric-indigo"
          >
            Manage Users
          </Link>
        </div>
      )}
    </div>
  );
}
