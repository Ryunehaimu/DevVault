import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

function parseRepo(repoUrl: string): {
  provider: "github" | "gitlab";
  ownerRepo: string;
} | null {
  const trimmed = repoUrl.trim().replace(/\.git$/, "").replace(/\/+$/, "");
  if (!trimmed) return null;

  if (trimmed.includes("gitlab.com/")) {
    const idx = trimmed.indexOf("gitlab.com/");
    return { provider: "gitlab", ownerRepo: trimmed.slice(idx + 11) };
  }
  if (trimmed.includes("github.com/")) {
    const idx = trimmed.indexOf("github.com/");
    return { provider: "github", ownerRepo: trimmed.slice(idx + 11) };
  }
  if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(trimmed)) {
    return { provider: "github", ownerRepo: trimmed };
  }
  return null;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const branch = (searchParams.get("branch") || "main").trim() || "main";

  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true, repoUrl: true, clientId: true },
  });

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (session.role === "CLIENT" && project.clientId !== session.clientId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!project.repoUrl) {
    return NextResponse.json(
      { error: "No repository URL configured on this project" },
      { status: 400 }
    );
  }

  const parsed = parseRepo(project.repoUrl);
  if (!parsed) {
    return NextResponse.json(
      { error: `Unsupported repository URL format: ${project.repoUrl}` },
      { status: 400 }
    );
  }

  try {
    if (parsed.provider === "github") {
      const apiUrl = `https://api.github.com/repos/${parsed.ownerRepo}/commits/${encodeURIComponent(
        branch
      )}`;
      const res = await fetch(apiUrl, {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "DevVault-App",
        },
        cache: "no-store",
      });
      if (!res.ok) {
        return NextResponse.json(
          {
            error:
              res.status === 404
                ? `Branch "${branch}" or repository "${parsed.ownerRepo}" not found (or private).`
                : `GitHub API returned ${res.status}`,
          },
          { status: res.status }
        );
      }
      const data = await res.json();
      return NextResponse.json({
        provider: "github",
        repo: parsed.ownerRepo,
        branch,
        sha: String(data.sha || "").slice(0, 7),
        message: data.commit?.message || "",
        author:
          data.commit?.author?.name ||
          data.author?.login ||
          "Unknown",
        date: data.commit?.author?.date || data.commit?.committer?.date || null,
        url: data.html_url || null,
      });
    }

    // GitLab
    const encodedProject = encodeURIComponent(parsed.ownerRepo);
    const glUrl = `https://gitlab.com/api/v4/projects/${encodedProject}/repository/commits/${encodeURIComponent(
      branch
    )}`;
    const res = await fetch(glUrl, { cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            res.status === 404
              ? `Branch "${branch}" or GitLab project "${parsed.ownerRepo}" not found (or private).`
              : `GitLab API returned ${res.status}`,
        },
        { status: res.status }
      );
    }
    const data = await res.json();
    return NextResponse.json({
      provider: "gitlab",
      repo: parsed.ownerRepo,
      branch,
      sha: String(data.short_id || data.id || "").slice(0, 7),
      message: data.message || data.title || "",
      author: data.author_name || "Unknown",
      date: data.committed_date || data.created_at || null,
      url: data.web_url || null,
    });
  } catch (err) {
    console.error("Repo lookup error:", err);
    return NextResponse.json(
      { error: "Failed to reach repository API" },
      { status: 502 }
    );
  }
}
