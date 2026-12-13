"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CommandPalette } from "./CommandPalette";
import { NewProjectModal } from "./NewProjectModal";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "COLLABORATOR" | "CLIENT";
  avatarInitials: string;
}

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navItems = [
    {
      href: "/",
      label: "Dashboard",
      icon: "dashboard",
      active: pathname === "/",
      roles: ["SUPER_ADMIN", "COLLABORATOR", "CLIENT"],
    },
    {
      href: "/projects",
      label: "Projects",
      icon: "folder_code",
      active: pathname.startsWith("/projects"),
      roles: ["SUPER_ADMIN", "COLLABORATOR", "CLIENT"],
    },
    {
      href: "/clients",
      label: "Clients",
      icon: "group",
      active: pathname.startsWith("/clients"),
      roles: ["SUPER_ADMIN", "COLLABORATOR"],
    },
    {
      href: "/infrastructure",
      label: "Infrastructure & Domains",
      icon: "dns",
      active: pathname.startsWith("/infrastructure"),
      roles: ["SUPER_ADMIN", "COLLABORATOR", "CLIENT"],
    },
    {
      href: "/master-data",
      label: "Master Dropdowns",
      icon: "list_alt",
      active: pathname.startsWith("/master-data"),
      roles: ["SUPER_ADMIN"],
    },
    {
      href: "/users",
      label: "Manage Users",
      icon: "manage_accounts",
      active: pathname.startsWith("/users"),
      roles: ["SUPER_ADMIN"],
    },
    {
      href: "/settings",
      label: "Settings",
      icon: "settings",
      active: pathname.startsWith("/settings"),
      roles: ["SUPER_ADMIN", "COLLABORATOR", "CLIENT"],
    },
  ].filter((item) => item.roles.includes(user.role));

  const roleLabel =
    user.role === "SUPER_ADMIN"
      ? "Principal Studio"
      : user.role === "COLLABORATOR"
      ? "Collaborator"
      : "Client Portal";

  return (
    <div className="min-h-screen flex bg-surface">
      {/* Collapsible Left Sidebar */}
      <aside
        className={`${
          collapsed ? "w-16" : "w-60"
        } shrink-0 min-h-screen bg-surface-container-low border-r border-outline-variant flex flex-col justify-between transition-all duration-150 no-print`}
      >
        <div className="flex flex-col">
          {/* Brand */}
          <div className="h-14 px-4 border-b border-outline-variant flex items-center justify-between gap-2">
            <Link href="/" className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded bg-primary flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-on-primary"
                  style={{ fontSize: "16px" }}
                >
                  terminal
                </span>
              </div>
              {!collapsed && (
                <span className="font-headline text-[15px] font-semibold text-on-surface tracking-tight truncate">
                  DevVault
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar"
              className="w-7 h-7 rounded flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: "18px" }}
              >
                dock_to_left
              </span>
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Main navigation" className="p-2 flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded text-[13px] font-medium transition-colors ${
                  item.active
                    ? "bg-surface-container text-on-surface border border-outline-variant"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                }`}
              >
                <span
                  className={`material-symbols-outlined shrink-0 ${
                    item.active ? "text-electric-indigo" : ""
                  }`}
                  style={{ fontSize: "18px" }}
                >
                  {item.icon}
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            ))}
          </nav>
        </div>

        {/* Workspace Profile */}
        <div className="p-2 border-t border-outline-variant">
          <Link
            href="/settings"
            className="flex items-center gap-2.5 px-2 py-1.5 rounded hover:bg-surface-container transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <span className="text-[11px] font-medium">{user.avatarInitials}</span>
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-[13px] font-medium text-on-surface truncate">
                  {user.name}
                </span>
                <span className="text-[11px] text-on-surface-variant truncate">
                  {roleLabel}
                </span>
              </div>
            )}
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 px-6 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="relative w-full h-9 pl-9 pr-16 rounded bg-surface-container border border-outline-variant text-left text-[13px] text-on-surface-variant hover:border-electric-indigo transition-colors flex items-center"
            >
              <span
                className="material-symbols-outlined text-on-surface-variant absolute left-3 pointer-events-none"
                style={{ fontSize: "16px" }}
              >
                search
              </span>
              <span className="truncate">Search projects, domains, invoices...</span>
              <kbd className="absolute right-2.5 px-1.5 py-0.5 rounded-sm bg-surface-container-highest border border-outline-variant font-mono text-[11px] text-on-surface">
                Ctrl + K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {user.role !== "CLIENT" && (
              <button
                type="button"
                onClick={() => setNewProjectOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary hover:bg-electric-indigo transition-colors text-[13px] font-medium"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "18px" }}
                >
                  add
                </span>
                <span>New Project</span>
              </button>
            )}
          </div>
        </header>

        <main className="p-6 flex flex-col gap-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <NewProjectModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
      />
    </div>
  );
}
