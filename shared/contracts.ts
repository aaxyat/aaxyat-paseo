import { defineRpc, defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const aaxyatSettingsSchema = z.object({
  injectAgentsMd: z.boolean().default(true),
  attachSkillTools: z.boolean().default(true),
  injectSkillIndex: z.boolean().default(true),
  slashCommands: z.enum(["all", "manual-only", "off"]).default("all"),
});

export type AaxyatSettings = z.infer<typeof aaxyatSettingsSchema>;

export const aaxyatSettings = defineSettings({
  id: "aaxyat-paseo-settings",
  scope: "host",
  version: 1,
  schema: aaxyatSettingsSchema,
});

export const getSkillContentRpc = defineRpc({
  name: "skills.get",
  input: z.object({ name: z.string().min(1) }),
  output: z.object({
    found: z.boolean(),
    name: z.string(),
    content: z.string(),
  }),
});

export const getDashboardRpc = defineRpc({
  name: "dashboard.get",
  input: z.object({
    workspaceCwd: z.string().optional(),
  }),
  output: z.object({
    paseoHome: z.string(),
    pluginsEnabled: z.boolean(),
    configuredPlugins: z.array(
      z.object({
        id: z.string(),
        enabled: z.boolean(),
        source: z.string(),
      }),
    ),
    mcpServers: z.array(
      z.object({
        name: z.string(),
        source: z.string(),
      }),
    ),
    globalInstructions: z.array(
      z.object({
        label: z.string(),
        path: z.string(),
        exists: z.boolean(),
        bytes: z.number(),
      }),
    ),
    durableWorkspace: z.object({
      path: z.string(),
      exists: z.boolean(),
      dirs: z.array(
        z.object({
          name: z.string(),
          exists: z.boolean(),
        }),
      ),
      helpersPresent: z.array(z.string()),
      helpersMissing: z.array(z.string()),
    }),
    workspaceFiles: z.array(
      z.object({
        name: z.string(),
        exists: z.boolean(),
      }),
    ),
    skillRoots: z.array(
      z.object({
        label: z.string(),
        count: z.number(),
      }),
    ),
    bundled: z.object({
      agentsMdChars: z.number(),
      totalSkills: z.number(),
      autoSkills: z.number(),
      manualSkills: z.number(),
    }),
  }),
});
