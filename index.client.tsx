import { settingsRpc } from "@getpaseo/plugin";
import type { PluginClientContext, PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { AaxyatScreen, AaxyatWorkspacePanel } from "./client/panel";
import { AaxyatSettingsScreen } from "./client/settings";
import {
  aaxyatSettings,
  aaxyatSettingsSchema,
  getSkillContentRpc,
} from "./shared/contracts";
import { BUNDLED_SKILLS } from "./shared/skills-catalog";

const aaxyatSettingsRpc = settingsRpc(aaxyatSettings.id);

function AaxyatSidebarItem({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon="Sparkles"
      label="aaxyat-paseo"
      active={currentScreen?.screenId === "dashboard"}
      onPress={() => openScreen({ screenId: "dashboard" })}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  const removers: Array<() => void> = [];

  removers.push(
    client.addScreen({
      id: "dashboard",
      title: "aaxyat-paseo",
      Component: AaxyatScreen,
    }),
  );

  removers.push(
    client.addSidebarHeaderItem({
      id: "dashboard",
      title: "aaxyat-paseo",
      Component: AaxyatSidebarItem,
    }),
  );

  removers.push(
    client.addWorkspacePanel({
      id: "overview",
      title: "aaxyat-paseo",
      icon: "Sparkles",
      locations: ["workspace", "explorer"],
      Component: AaxyatWorkspacePanel,
    }),
  );

  removers.push(
    client.addCommandCenterItem({
      id: "open-overview",
      title: "Open aaxyat-paseo panel",
      icon: "Sparkles",
      context: "workspace",
      onSelect({ openPanel }) {
        openPanel("overview");
      },
    }),
  );

  removers.push(
    client.addSlashCommand({
      name: "aaxyat-panel",
      description: "Open the aaxyat-paseo workspace panel",
      argumentHint: "",
      context: "agent",
      onSubmit({ openPanel }) {
        openPanel("overview");
      },
    }),
  );

  removers.push(
    client.addSettingsScreen({
      id: "settings",
      title: "aaxyat-paseo",
      icon: "Sparkles",
      Component: AaxyatSettingsScreen,
    }),
  );

  removers.push(
    client.addSlashCommand({
      name: "aaxyat-paseo",
      description: "Open aaxyat-paseo settings",
      argumentHint: "",
      context: "agent",
      onSubmit({ openSettings }) {
        openSettings("settings");
      },
    }),
  );

  for (const skill of BUNDLED_SKILLS) {
    removers.push(
      client.addSlashCommand({
        name: skill.slashName,
        description: skill.description,
        argumentHint: "[prompt]",
        context: "agent",
        async onSubmit({ args, agent, paseo, rpc }) {
          const state = await rpc(aaxyatSettingsRpc.read, {});
          const settings =
            state.status === "ready"
              ? aaxyatSettingsSchema.parse(state.values)
              : aaxyatSettingsSchema.parse({});

          if (settings.slashCommands === "off") {
            return;
          }
          if (settings.slashCommands === "manual-only" && !skill.disableModelInvocation) {
            return;
          }

          const res = await rpc(getSkillContentRpc, { name: skill.name });
          if (!res.found) {
            return;
          }

          const trimmed = args.trim();
          const prompt = trimmed
            ? `Apply the "${res.name}" skill instructions below to complete the request.\n\n${res.content}\n\n---\nUser request:\n${trimmed}`
            : `Apply the "${res.name}" skill instructions below to the current context.\n\n${res.content}`;

          await paseo.agents.ref(agent.id).send(prompt);
        },
      }),
    );
  }

  return () => {
    for (const remove of removers) {
      remove();
    }
  };
}
