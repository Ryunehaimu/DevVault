"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface InfraItem {
  id: string;
  type: "DOMAIN" | "HOSTING";
  provider: string;
  nameOrIp: string;
  specs: string | null;
  ownership: "AGENCY" | "CLIENT";
  autoRenew: boolean;
  registeredAt: string;
  expiredAt: string;
  panelUrl: string | null;
  username: string | null;
  daysLeft: number;
}

export interface EnvMaskedItem {
  id: string;
  envType: "PRODUCTION" | "STAGING";
  maskedLines: Array<{ key: string; value: string; isSecret: boolean }>;
  dbHost: string | null;
  dbPort: string | null;
  dbName: string | null;
  dbUser: string | null;
  dbAdminUrl: string | null;
  adminAppEmail: string | null;
  thirdPartyPreviews: Array<{
    name: string;
    category: string;
    keyPreview: string;
    status: string;
  }>;
}

export interface MasterNodeOption {
  id: string;
  type: "DOMAIN" | "HOSTING";
  provider: string;
  nameOrIp: string;
  currentProjectName: string | null;
}

export function InfraVaultClient({
  projectId,
  infrastructures,
  masterNodes = [],
  environment,
  isSuperAdmin,
}: {
  projectId: string;
  infrastructures: InfraItem[];
  masterNodes?: MasterNodeOption[];
  environment: EnvMaskedItem | null;
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, string>>({});
  const [envShown, setEnvShown] = useState(false);
  const [decryptedEnvText, setDecryptedEnvText] = useState<string | null>(null);
  const [decryptedDbPass, setDecryptedDbPass] = useState<string | null>(null);
  const [decryptedAdminPass, setDecryptedAdminPass] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editEnvOpen, setEditEnvOpen] = useState(false);
  const [envDraft, setEnvDraft] = useState("");
  const [addInfraOpen, setAddInfraOpen] = useState(false);
  const [editingInfraId, setEditingInfraId] = useState<string | null>(null);
  const [nodeSource, setNodeSource] = useState<"MASTER" | "CLIENT" | "NEW">(
    "MASTER"
  );
  const [selectedMasterId, setSelectedMasterId] = useState(
    masterNodes[0]?.id || ""
  );
  const [infraForm, setInfraForm] = useState({
    type: "DOMAIN",
    provider: "Cloudflare",
    nameOrIp: "",
    specs: "",
    ownership: "AGENCY",
    panelUrl: "",
    username: "",
    secret: "",
    expiredAt: "",
  });

  const flashCopied = (key: string) => {
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1500);
  };

  async function toggleInfraSecret(id: string) {
    if (revealedSecrets[id] !== undefined) {
      setRevealedSecrets((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    const res = await fetch(`/api/infrastructures/${id}/reveal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REVEAL" }),
    });
    if (res.ok) {
      const data = await res.json();
      setRevealedSecrets((prev) => ({ ...prev, [id]: data.secret }));
    }
  }

  async function copyInfraSecret(id: string) {
    let val = revealedSecrets[id];
    if (val === undefined) {
      const res = await fetch(`/api/infrastructures/${id}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "COPY" }),
      });
      if (res.ok) {
        const data = await res.json();
        val = data.secret;
      }
    }
    if (val) {
      await navigator.clipboard.writeText(val);
      flashCopied(`secret-${id}`);
    }
  }

  async function toggleEnvSecrets() {
    if (!environment) return;
    if (envShown) {
      setEnvShown(false);
      return;
    }
    if (!decryptedEnvText) {
      const res = await fetch(`/api/environments/${environment.id}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REVEAL_ENV" }),
      });
      if (res.ok) {
        const data = await res.json();
        setDecryptedEnvText(data.envContent);
        setDecryptedDbPass(data.dbPass);
        setDecryptedAdminPass(data.adminAppPass);
      }
    }
    setEnvShown(true);
  }

  async function copyEnvFile() {
    if (!environment) return;
    let text = decryptedEnvText;
    if (!text) {
      const res = await fetch(`/api/environments/${environment.id}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "COPY_ENV" }),
      });
      if (res.ok) {
        const data = await res.json();
        text = data.envContent;
        setDecryptedEnvText(text);
      }
    }
    if (text) {
      await navigator.clipboard.writeText(text);
      flashCopied("env-all");
    }
  }

  async function downloadEnvFile() {
    if (!environment) return;
    let text = decryptedEnvText;
    if (!text) {
      const res = await fetch(`/api/environments/${environment.id}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "DOWNLOAD_ENV" }),
      });
      if (res.ok) {
        const data = await res.json();
        text = data.envContent;
      }
    }
    if (text) {
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `.env.${environment.envType.toLowerCase()}`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }

  async function openEditEnv() {
    if (!environment) return;
    if (!decryptedEnvText) {
      const res = await fetch(`/api/environments/${environment.id}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "EDIT_ENV_OPEN" }),
      });
      if (res.ok) {
        const data = await res.json();
        setDecryptedEnvText(data.envContent);
        setEnvDraft(data.envContent);
      }
    } else {
      setEnvDraft(decryptedEnvText);
    }
    setEditEnvOpen(true);
  }

  async function saveEnvEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!environment) return;
    const res = await fetch("/api/environments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: environment.id,
        projectId,
        envContent: envDraft,
      }),
    });
    if (res.ok) {
      setDecryptedEnvText(envDraft);
      setEditEnvOpen(false);
      router.refresh();
    }
  }

  function openAddInfra() {
    setEditingInfraId(null);
    setNodeSource(masterNodes.length > 0 ? "MASTER" : "CLIENT");
    setSelectedMasterId(masterNodes[0]?.id || "");
    setInfraForm({
      type: "DOMAIN",
      provider: "Cloudflare",
      nameOrIp: "",
      specs: "",
      ownership: "AGENCY",
      panelUrl: "",
      username: "",
      secret: "",
      expiredAt: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
    });
    setAddInfraOpen(true);
  }

  function openEditInfra(inf: InfraItem) {
    setEditingInfraId(inf.id);
    setNodeSource("NEW");
    setInfraForm({
      type: inf.type,
      provider: inf.provider,
      nameOrIp: inf.nameOrIp,
      specs: inf.specs || "",
      ownership: inf.ownership,
      panelUrl: inf.panelUrl || "",
      username: inf.username || "",
      secret: "",
      expiredAt: inf.expiredAt ? inf.expiredAt.slice(0, 10) : "",
    });
    setAddInfraOpen(true);
  }

  async function handleAddInfra(e: React.FormEvent) {
    e.preventDefault();
    if (!editingInfraId && nodeSource === "MASTER") {
      if (!selectedMasterId) return;
      const res = await fetch(`/api/infrastructures/${selectedMasterId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attachProjectId: projectId }),
      });
      if (res.ok) {
        setAddInfraOpen(false);
        router.refresh();
      }
      return;
    }

    const url = editingInfraId
      ? `/api/infrastructures/${editingInfraId}`
      : "/api/infrastructures";
    const method = editingInfraId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...infraForm,
        ownership:
          !editingInfraId && nodeSource === "CLIENT"
            ? "CLIENT"
            : infraForm.ownership,
        projectId,
      }),
    });
    if (res.ok) {
      setAddInfraOpen(false);
      router.refresh();
    }
  }

  async function handleDeleteInfra(inf: InfraItem) {
    if (!window.confirm(`Unlink "${inf.nameOrIp}" from this project?`)) {
      return;
    }
    const res = await fetch(`/api/infrastructures/${inf.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ detachProjectId: projectId }),
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Domains & Hosting */}
      <div className="lg:col-span-6 flex flex-col gap-6">
        {isSuperAdmin && (
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-base font-semibold text-on-surface">
              Domains &amp; Hosting Nodes
            </h2>
            <button
              type="button"
              onClick={openAddInfra}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-surface-container border border-outline-variant text-xs font-medium text-on-surface hover:border-electric-indigo"
            >
              <span className="material-symbols-outlined" style={{ fontSize: "16px" }}>
                add
              </span>
              <span>Add Node</span>
            </button>
          </div>
        )}

        {infrastructures.map((inf) => {
          const isUrgent = inf.daysLeft <= 14;
          const badgeClass = isUrgent
            ? "bg-amber-container text-on-amber-container border-amber-accent/30"
            : "bg-emerald-container text-on-emerald-container border-emerald-accent/30";
          const dotClass = isUrgent ? "bg-amber-accent" : "bg-emerald-accent";
          const shownSecret = revealedSecrets[inf.id];

          return (
            <article
              key={inf.id}
              className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4"
            >
              <header className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-electric-indigo"
                    style={{ fontSize: "20px" }}
                  >
                    {inf.type === "DOMAIN" ? "language" : "dns"}
                  </span>
                  <h3 className="font-headline text-lg font-semibold text-on-surface">
                    {inf.type === "DOMAIN" ? "Domain Details" : "Hosting & Server"}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[11px] font-medium tabular-nums ${badgeClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                    <span>
                      {inf.daysLeft > 0
                        ? `Active - ${inf.daysLeft} days left`
                        : "Expired"}
                    </span>
                  </span>
                  {isSuperAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Edit node"
                        onClick={() => openEditInfra(inf)}
                        className="w-7 h-7 rounded bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center"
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
                        title="Delete node"
                        onClick={() => handleDeleteInfra(inf)}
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
                  )}
                </div>
              </header>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[11px] font-medium text-on-surface-variant block">
                    {inf.type === "DOMAIN" ? "Registrar / DNS" : "Provider"}
                  </span>
                  <span className="text-sm text-on-surface">{inf.provider}</span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-on-surface-variant block">
                    {inf.type === "DOMAIN" ? "Primary Domain" : "IP Address / Host"}
                  </span>
                  <span className="font-mono text-[13px] text-on-surface">
                    {inf.nameOrIp}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-on-surface-variant block">
                    {inf.specs ? "Server Specs" : "Ownership"}
                  </span>
                  <span className="font-mono text-xs text-on-surface-variant">
                    {inf.specs || inf.ownership}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-on-surface-variant block">
                    Expiration Date
                  </span>
                  <span className="font-mono text-xs text-on-surface tabular-nums">
                    {new Date(inf.expiredAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "2-digit",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>

              {isSuperAdmin && (
                <div className="pt-2 border-t border-outline-variant flex flex-col gap-2">
                  {inf.panelUrl && (
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded bg-surface-container-lowest border border-outline-variant">
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-on-surface-variant block">
                          Panel URL
                        </span>
                        <span className="font-mono text-xs text-on-surface truncate block">
                          {inf.panelUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(inf.panelUrl || "");
                          flashCopied(`url-${inf.id}`);
                        }}
                        className="w-8 h-8 rounded bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center shrink-0"
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: "16px" }}
                        >
                          {copiedId === `url-${inf.id}` ? "check" : "content_copy"}
                        </span>
                      </button>
                    </div>
                  )}

                  {inf.username && (
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded bg-surface-container-lowest border border-outline-variant">
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-on-surface-variant block">
                          Username
                        </span>
                        <span className="font-mono text-xs text-on-surface truncate block">
                          {inf.username}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(inf.username || "");
                          flashCopied(`user-${inf.id}`);
                        }}
                        className="w-8 h-8 rounded bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center shrink-0"
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: "16px" }}
                        >
                          {copiedId === `user-${inf.id}` ? "check" : "content_copy"}
                        </span>
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 p-2.5 rounded bg-surface-container-lowest border border-outline-variant">
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-on-surface-variant block">
                        Password / Secret (AES-256-GCM)
                      </span>
                      <span className="font-mono text-xs text-on-surface">
                        {shownSecret !== undefined
                          ? shownSecret || "(empty)"
                          : "••••••••••••••••••••"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleInfraSecret(inf.id)}
                        aria-label="Reveal password"
                        className="w-8 h-8 rounded bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center"
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: "16px" }}
                        >
                          {shownSecret !== undefined
                            ? "visibility_off"
                            : "visibility"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyInfraSecret(inf.id)}
                        aria-label="Copy password"
                        className="w-8 h-8 rounded bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center"
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: "16px" }}
                        >
                          {copiedId === `secret-${inf.id}` ? "check" : "content_copy"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Right Column: .env Vault + DB/Admin + Third-Party API Keys */}
      <div className="lg:col-span-6 flex flex-col gap-6">
        {!isSuperAdmin ? (
          <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-amber-accent">
              <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>
                lock
              </span>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Encrypted Technical Vault
              </h2>
            </div>
            <p className="text-sm text-on-surface-variant">
              Environment variables (.env), database passwords, and third-party API keys are encrypted with AES-256-GCM and restricted to Super Admin access only.
            </p>
          </article>
        ) : (
          environment && (
            <>
              <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4">
                <header className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                  <div className="flex items-center gap-2">
                    <span
                      className="material-symbols-outlined text-electric-indigo"
                      style={{ fontSize: "20px" }}
                    >
                      lock
                    </span>
                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                      Secure Environment Variables (.env)
                    </h2>
                  </div>
                  <span className="font-mono text-xs px-2 py-0.5 rounded-sm bg-surface-container-highest text-on-surface">
                    {environment.envType.toLowerCase()}
                  </span>
                </header>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={toggleEnvSecrets}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:bg-surface-container-highest text-[13px] font-medium"
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: "16px" }}
                    >
                      {envShown ? "visibility_off" : "visibility"}
                    </span>
                    <span>{envShown ? "Hide Secrets" : "Reveal Secrets"}</span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={openEditEnv}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:bg-surface-container-highest text-xs font-medium"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: "15px" }}
                      >
                        edit
                      </span>
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={copyEnvFile}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:bg-surface-container-highest text-xs font-medium"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: "15px" }}
                      >
                        {copiedId === "env-all" ? "check" : "content_copy"}
                      </span>
                      <span>{copiedId === "env-all" ? "Copied" : "Copy .env"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={downloadEnvFile}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-primary text-on-primary hover:bg-electric-indigo text-xs font-medium"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: "15px" }}
                      >
                        download
                      </span>
                      <span>Download .env</span>
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded bg-surface-container-lowest border border-outline-variant font-mono text-xs flex flex-col gap-1 overflow-x-auto">
                  {envShown && decryptedEnvText
                    ? decryptedEnvText.split("\n").map((line, i) => {
                        const eqIdx = line.indexOf("=");
                        if (eqIdx === -1) {
                          return (
                            <div key={i} className="text-on-surface-variant">
                              {line || "\u00A0"}
                            </div>
                          );
                        }
                        const k = line.slice(0, eqIdx + 1);
                        const v = line.slice(eqIdx + 1);
                        return (
                          <div key={i} className="whitespace-pre">
                            <span className="text-on-primary-container">{k}</span>
                            <span className="text-on-emerald-container">{v}</span>
                          </div>
                        );
                      })
                    : environment.maskedLines.map((item, i) => (
                        <div key={i} className="whitespace-pre">
                          <span className="text-on-primary-container">
                            {item.key}=
                          </span>
                          <span
                            className={
                              item.isSecret
                                ? "text-on-surface-variant"
                                : "text-on-emerald-container"
                            }
                          >
                            {item.value}
                          </span>
                        </div>
                      ))}
                </div>
              </article>

              {/* Database & Default App Admin Card */}
              <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-3">
                <header className="flex items-center justify-between pb-2 border-b border-outline-variant">
                  <div className="flex items-center gap-2">
                    <span
                      className="material-symbols-outlined text-electric-indigo"
                      style={{ fontSize: "20px" }}
                    >
                      database
                    </span>
                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                      Database &amp; App Admin Seed
                    </h2>
                  </div>
                </header>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded bg-surface-container-low border border-outline-variant">
                    <span className="text-on-surface-variant block">DB Host / Name</span>
                    <span className="font-mono text-on-surface">
                      {environment.dbHost || "127.0.0.1"} / {environment.dbName || "—"}
                    </span>
                  </div>
                  <div className="p-2.5 rounded bg-surface-container-low border border-outline-variant">
                    <span className="text-on-surface-variant block">DB User / Pass</span>
                    <span className="font-mono text-on-surface">
                      {environment.dbUser || "root"} /{" "}
                      {envShown ? decryptedDbPass || "(empty)" : "••••••••"}
                    </span>
                  </div>
                  <div className="col-span-2 p-2.5 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between">
                    <div>
                      <span className="text-on-surface-variant block">
                        Default App Super Admin
                      </span>
                      <span className="font-mono text-on-surface">
                        {environment.adminAppEmail || "—"} ·{" "}
                        {envShown ? decryptedAdminPass || "—" : "••••••••"}
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              {/* Third-Party API Keys */}
              <article className="bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4">
                <header className="flex items-center justify-between pb-2 border-b border-outline-variant">
                  <div className="flex items-center gap-2">
                    <span
                      className="material-symbols-outlined text-electric-indigo"
                      style={{ fontSize: "20px" }}
                    >
                      key
                    </span>
                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                      Third-Party API Keys
                    </h2>
                  </div>
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    {environment.thirdPartyPreviews.length} Integrations
                  </span>
                </header>

                <div className="flex flex-col gap-2">
                  {environment.thirdPartyPreviews.map((tp, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 p-3 rounded bg-surface-container-low border border-outline-variant"
                    >
                      <div>
                        <span className="text-sm font-semibold text-on-surface block">
                          {tp.name}
                        </span>
                        <span className="font-mono text-xs text-on-surface-variant">
                          {tp.keyPreview}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-sm bg-emerald-container text-on-emerald-container border border-emerald-accent/30">
                        {tp.status}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            </>
          )
        )}
      </div>

      {/* Edit .env Modal */}
      {editEnvOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setEditEnvOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Edit Encrypted .env
            </h2>
            <form onSubmit={saveEnvEdit} className="flex flex-col gap-3">
              <textarea
                rows={12}
                value={envDraft}
                onChange={(e) => setEnvDraft(e.target.value)}
                className="p-3 rounded bg-surface-container-lowest border border-outline-variant font-mono text-xs text-on-surface focus:outline-none focus:border-electric-indigo"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditEnvOpen(false)}
                  className="px-4 py-2 rounded bg-surface-container-high text-sm text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-medium"
                >
                  Encrypt &amp; Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Infrastructure Modal */}
      {addInfraOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setAddInfraOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              {editingInfraId
                ? "Edit Domain / Hosting Node"
                : "Assign Domain / Hosting Node"}
            </h2>
            {!editingInfraId && (
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded bg-surface-container-lowest border border-outline-variant text-xs">
                <button
                  type="button"
                  onClick={() => setNodeSource("MASTER")}
                  className={`py-1.5 px-2 rounded font-medium ${
                    nodeSource === "MASTER"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  From Master
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNodeSource("CLIENT");
                    setInfraForm((f) => ({ ...f, ownership: "CLIENT" }));
                  }}
                  className={`py-1.5 px-2 rounded font-medium ${
                    nodeSource === "CLIENT"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Dari Client
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNodeSource("NEW");
                    setInfraForm((f) => ({ ...f, ownership: "AGENCY" }));
                  }}
                  className={`py-1.5 px-2 rounded font-medium ${
                    nodeSource === "NEW"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  New Agency
                </button>
              </div>
            )}
            <form onSubmit={handleAddInfra} className="flex flex-col gap-3">
              {!editingInfraId && nodeSource === "MASTER" ? (
                <div className="flex flex-col gap-2">
                  <label className="text-xs text-on-surface-variant">
                    Select from Master Infrastructure &amp; Domains
                  </label>
                  <select
                    required
                    value={selectedMasterId}
                    onChange={(e) => setSelectedMasterId(e.target.value)}
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  >
                    {masterNodes.length === 0 && (
                      <option value="">No unassigned master nodes</option>
                    )}
                    {masterNodes.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.type}] {m.nameOrIp} — {m.provider}
                        {m.currentProjectName
                          ? ` (Currently: ${m.currentProjectName})`
                          : " (Master)"}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  {nodeSource === "CLIENT" && !editingInfraId && (
                    <div className="p-2.5 rounded bg-emerald-container/40 border border-emerald-accent/30 text-xs text-on-emerald-container">
                      Client-Owned Node: Managed by client (credentials optional).
                    </div>
                  )}
                  <select
                    value={infraForm.type}
                    onChange={(e) =>
                      setInfraForm({ ...infraForm, type: e.target.value })
                    }
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  >
                    <option value="DOMAIN">Domain</option>
                    <option value="HOSTING">Hosting / VPS</option>
                  </select>
                  <input
                    required
                    placeholder="Provider (e.g. Cloudflare, DigitalOcean, Client Registrar)"
                    value={infraForm.provider}
                    onChange={(e) =>
                      setInfraForm({ ...infraForm, provider: e.target.value })
                    }
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  />
                  <input
                    required
                    placeholder="Domain Name or IP Address"
                    value={infraForm.nameOrIp}
                    onChange={(e) =>
                      setInfraForm({ ...infraForm, nameOrIp: e.target.value })
                    }
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                  />
                  <input
                    placeholder="Specs (optional, e.g. 2 vCPU / 4GB RAM)"
                    value={infraForm.specs}
                    onChange={(e) =>
                      setInfraForm({ ...infraForm, specs: e.target.value })
                    }
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  />
                  <input
                    placeholder="Panel URL (optional)"
                    value={infraForm.panelUrl}
                    onChange={(e) =>
                      setInfraForm({ ...infraForm, panelUrl: e.target.value })
                    }
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                  />
                  <input
                    placeholder="Username (optional)"
                    value={infraForm.username}
                    onChange={(e) =>
                      setInfraForm({ ...infraForm, username: e.target.value })
                    }
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                  />
                  <input
                    type="password"
                    placeholder="Password / SSH Secret (optional, AES-256 encrypted)"
                    value={infraForm.secret}
                    onChange={(e) =>
                      setInfraForm({ ...infraForm, secret: e.target.value })
                    }
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                  />
                  <input
                    type="date"
                    required
                    value={infraForm.expiredAt}
                    onChange={(e) =>
                      setInfraForm({ ...infraForm, expiredAt: e.target.value })
                    }
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  />
                </>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddInfraOpen(false)}
                  className="px-4 py-2 rounded bg-surface-container-high text-sm text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-medium"
                >
                  Save Node
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
