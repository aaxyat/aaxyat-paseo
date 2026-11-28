import type { PluginServerContext } from "@getpaseo/plugin/server";
import { getDashboard } from "./server/dashboard";
import {
  buildAgentsMdPrompt,
  buildSkillIndexPrompt,
  getSkillContent,
  listSkillsTool,
  readSkillTool,
} from "./server/skills";
import {
  aaxyatSettings,
  aaxyatSettingsSchema,
  getDashboardRpc,
  getSkillContentRpc,
} from "./shared/contracts";

export default function contribute(server: PluginServerContext) {
  const settingsStore = server.registerSettings(aaxyatSettings);
  server.handle(getSkillContentRpc, getSkillContent);
  server.handle(getDashboardRpc, getDashboard);

  const removeHook = server.addHook("agent.open.before", async ({ request }) => {
    if (request.background || request.purpose === "history") {
      return undefined;
    }

    const state = await settingsStore.read();
    const settings =
      state.status === "ready" ? state.values : aaxyatSettingsSchema.parse({});

    const nextPrompt = [...(request.appendSystemPrompt ?? [])];
    if (settings.injectAgentsMd) {
      const agentsMd = buildAgentsMdPrompt();
      if (agentsMd) {
        nextPrompt.push(agentsMd);
      }
    }
    if (settings.injectSkillIndex) {
      nextPrompt.push(buildSkillIndexPrompt());
    }

    const nextTools = [...request.tools];
    if (settings.attachSkillTools) {
      const existingNames = new Set(nextTools.map((tool) => tool.name));
      if (!existingNames.has(listSkillsTool.name)) {
        nextTools.push(listSkillsTool);
      }
      if (!existingNames.has(readSkillTool.name)) {
        nextTools.push(readSkillTool);
      }
    }

    console.log(
      `[aaxyat-paseo] agent.open.before provider=${request.provider} agent=${request.agentId} tools=${nextTools.map((t) => t.name).join(",")} promptParts=${nextPrompt.length}`,
    );

    return {
      ...request,
      appendSystemPrompt: nextPrompt,
      tools: nextTools,
    };
  });

  return () => {
    removeHook();
  };
}
