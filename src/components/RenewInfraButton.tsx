"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function RenewInfraButton({
  id,
  currentExpiredAt,
  primary = false,
}: {
  id: string;
  currentExpiredAt: string;
  primary?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleRenew() {
    setLoading(true);
    try {
      const nextYear = new Date(currentExpiredAt);
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      await fetch(`/api/infrastructures/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiredAt: nextYear.toISOString() }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleRenew}
      className={`px-2.5 py-1.5 rounded text-[13px] font-medium transition-colors shrink-0 disabled:opacity-50 ${
        primary
          ? "bg-primary text-on-primary hover:bg-electric-indigo"
          : "bg-surface-container-high border border-outline-variant text-on-surface hover:bg-surface-container-highest"
      }`}
    >
      {loading ? "Renewing..." : "Renew +1Y"}
    </button>
  );
}
