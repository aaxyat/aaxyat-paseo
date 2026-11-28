import { access, readdir, readFile, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { RpcInput } from "@getpaseo/plugin";
import type { getDashboardRpc } from "../shared/contracts";
import { BUNDLED_SKILLS } from "../shared/skills-catalog";
import { BUNDLED_AGENTS_MD } from "./bundled-content";

const EXPECTED_HELPERS = [
  "preflight",
  "manifest",
  "rm",
  "gate-rm",
  "undo-rm",
  "git-snapshot",
  "ssh-probe",
  "ssh-verify",
  "sshd-apply",
  "retention",
] as const;

async function pathExists(target: string): Promise<boolean> {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

async function readJsonSafe(target: string): Promise<Record<string, unknown> | null> {
  try {
    const raw = await readFile(target, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

async function countEntries(dir: string): Promise<number> {
  try {
    const items = await readdir(dir);
    return items.filter((name) => !name.startsWith(".")).length;
  } catch {
    return 0;
  }
}

export async function getDashboard({ workspaceCwd }: RpcInput<typeof getDashboardRpc>) {
  const home = os.homedir();
  const paseoHome = process.env.PASEO_HOME || path.join(home, ".paseo");
  const paseoConfig = await readJsonSafe(path.join(paseoHome, "config.json"));

  const pluginsEnabled = paseoConfig?.pluginsEnabled === true;
  const rawPlugins =
    paseoConfig?.plugins && typeof paseoConfig.plugins === "object"
      ? (paseoConfig.plugins as Record<string, Record<string, unknown>>)
      : {};
  const configuredPlugins = Object.entries(rawPlugins)
    .map(([id, entry]) => ({
      id,
      enabled: entry?.enabled !== false,
      source: String(entry?.path ?? entry?.source ?? "configured"),
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const mcpServers: Array<{ name: string; source: string }> = [];
  const daemonCfg = paseoConfig?.daemon as Record<string, unknown> | undefined;
  const daemonMcp = daemonCfg?.mcp as Record<string, unknown> | undefined;
  if (daemonMcp?.injectIntoAgents === true) {
    mcpServers.push({ name: "paseo", source: "daemon.mcp.injectIntoAgents" });
  }

  const geminiMcp = await readJsonSafe(path.join(home, ".gemini/config/mcp_config.json"));
  const geminiServers =
    geminiMcp?.mcpServers && typeof geminiMcp.mcpServers === "object"
      ? (geminiMcp.mcpServers as Record<string, unknown>)
      : {};
  for (const name of Object.keys(geminiServers).sort()) {
    mcpServers.push({ name, source: "~/.gemini/config/mcp_config.json" });
  }

  try {
    const geminiPlugins = await readdir(path.join(home, ".gemini/config/plugins"));
    for (const name of geminiPlugins.sort()) {
      if (!name.startsWith(".")) {
        mcpServers.push({ name, source: "~/.gemini/config/plugins" });
      }
    }
  } catch {
    // Directory optional
  }

  const globalTargets = [
    { label: "~/.agents/AGENTS.md", path: path.join(home, ".agents/AGENTS.md") },
    { label: "~/.gemini/GEMINI.md", path: path.join(home, ".gemini/GEMINI.md") },
    { label: "~/.claude/CLAUDE.md", path: path.join(home, ".claude/CLAUDE.md") },
    { label: "~/.codex/AGENTS.md", path: path.join(home, ".codex/AGENTS.md") },
    { label: "~/.config/opencode/AGENTS.md", path: path.join(home, ".config/opencode/AGENTS.md") },
  ];
  const globalInstructions = await Promise.all(
    globalTargets.map(async (item) => {
      try {
        const info = await stat(item.path);
        return { ...item, exists: info.isFile(), bytes: info.size };
      } catch {
        return { ...item, exists: false, bytes: 0 };
      }
    }),
  );

  const agentsRoot = process.env.AGENTS_WORKSPACE || path.join(home, "Documents/Agents");
  const agentsExists = await pathExists(agentsRoot);
  const dirs = await Promise.all(
    ["bin", "data", "logs", "state", "tmp"].map(async (name) => ({
      name,
      exists: await pathExists(path.join(agentsRoot, name)),
    })),
  );
  const helperChecks = await Promise.all(
    EXPECTED_HELPERS.map(async (name) => ({
      name,
      exists: await pathExists(path.join(agentsRoot, "bin", name)),
    })),
  );

  const workspaceTargets = ["AGENTS.md", "CLAUDE.md", "paseo.json", ".worktreeinclude"];
  const workspaceFiles = workspaceCwd
    ? await Promise.all(
        workspaceTargets.map(async (name) => ({
          name,
          exists: await pathExists(path.join(workspaceCwd, name)),
        })),
      )
    : [];

  const skillRoots = await Promise.all(
    [
      { label: "~/.agents/skills", dir: path.join(home, ".agents/skills") },
      { label: "~/.gemini/config/skills", dir: path.join(home, ".gemini/config/skills") },
      { label: "~/.claude/skills", dir: path.join(home, ".claude/skills") },
    ].map(async (item) => ({
      label: item.label,
      count: await countEntries(item.dir),
    })),
  );

  const manualSkills = BUNDLED_SKILLS.filter((s) => s.disableModelInvocation).length;

  return {
    paseoHome,
    pluginsEnabled,
    configuredPlugins,
    mcpServers,
    globalInstructions,
    durableWorkspace: {
      path: agentsRoot,
      exists: agentsExists,
      dirs,
      helpersPresent: helperChecks.filter((h) => h.exists).map((h) => h.name),
      helpersMissing: helperChecks.filter((h) => !h.exists).map((h) => h.name),
    },
    workspaceFiles,
    skillRoots,
    bundled: {
      agentsMdChars: BUNDLED_AGENTS_MD.length,
      totalSkills: BUNDLED_SKILLS.length,
      autoSkills: BUNDLED_SKILLS.length - manualSkills,
      manualSkills,
    },
  };
}
