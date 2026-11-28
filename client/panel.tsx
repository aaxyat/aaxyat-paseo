import {
  type PluginScreenProps,
  type PluginSurfaceProps,
  type PluginWorkspacePanelProps,
  useRpc,
  useSettings,
  useWorkspace,
  useWorkspaces,
} from "@getpaseo/plugin/client";
import {
  copyText,
  Icon,
  Loading,
  ScrollView,
  TextInput,
  useToast,
} from "@getpaseo/plugin/client/ui";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { aaxyatSettings, getDashboardRpc } from "../shared/contracts";
import { BUNDLED_SKILLS } from "../shared/skills-catalog";

function StatusBadge({
  label,
  tone,
  colors,
}: {
  label: string;
  tone: "success" | "warning" | "muted";
  colors: PluginSurfaceProps["theme"]["colors"];
}) {
  const textColor =
    tone === "success"
      ? colors.statusSuccess
      : tone === "warning"
        ? colors.statusWarning
        : colors.foregroundMuted;

  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface2,
      }}
    >
      <Text style={{ color: textColor, fontSize: 11, fontWeight: "600" }}>{label}</Text>
    </View>
  );
}

export function AaxyatWorkspacePanel({ theme, layout, workspaceId }: PluginWorkspacePanelProps) {
  return <AaxyatDashboard theme={theme} layout={layout} workspaceId={workspaceId} />;
}

export function AaxyatScreen({ theme, layout }: PluginScreenProps) {
  const workspaces = useWorkspaces();
  const activeWorkspaceId = workspaces[0]?.id;
  return <AaxyatDashboard theme={theme} layout={layout} workspaceId={activeWorkspaceId} />;
}

function AaxyatDashboard({
  theme,
  layout,
  workspaceId,
}: {
  theme: PluginSurfaceProps["theme"];
  layout: PluginSurfaceProps["layout"];
  workspaceId?: string;
}) {
  const workspace = useWorkspace(workspaceId ?? "", (item) => ({
    name: item.name,
    directory: item.directory,
    branch: item.branch,
    kind: item.kind,
  }));
  const fetchDashboard = useRpc(getDashboardRpc);
  const settings = useSettings(aaxyatSettings);
  const toast = useToast();
  const [skillFilter, setSkillFilter] = useState("");
  const [showAllSkills, setShowAllSkills] = useState(false);

  const dashboard = useQuery({
    queryKey: ["aaxyat-paseo", "dashboard", workspaceId, workspace?.directory ?? ""],
    queryFn: () => fetchDashboard({ workspaceCwd: workspace?.directory }),
  });

  const filteredSkills = useMemo(() => {
    const q = skillFilter.trim().toLowerCase();
    const matches = q
      ? BUNDLED_SKILLS.filter(
          (skill) =>
            skill.name.toLowerCase().includes(q) ||
            skill.slashName.includes(q) ||
            skill.description.toLowerCase().includes(q),
        )
      : BUNDLED_SKILLS;
    return showAllSkills || q ? matches : matches.slice(0, 20);
  }, [skillFilter, showAllSkills]);

  const colors = theme.colors;
  const pad = layout.compact ? 14 : 20;

  const styles = useMemo(
    () => ({
      root: {
        flex: 1,
        backgroundColor: colors.surface0,
      },
      content: {
        padding: pad,
        gap: 14,
      },
      card: {
        backgroundColor: colors.surface1,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.border,
        padding: layout.compact ? 12 : 14,
        gap: 10,
      },
      rowBetween: {
        flexDirection: "row" as const,
        alignItems: "center" as const,
        justifyContent: "space-between" as const,
        gap: 8,
      },
      wrapRow: {
        flexDirection: "row" as const,
        flexWrap: "wrap" as const,
        gap: 8,
      },
      title: {
        color: colors.foreground,
        fontSize: layout.compact ? 17 : 19,
        fontWeight: "700" as const,
      },
      sectionTitle: {
        color: colors.foreground,
        fontSize: 13,
        fontWeight: "700" as const,
      },
      body: {
        color: colors.foreground,
        fontSize: 13,
      },
      muted: {
        color: colors.foregroundMuted,
        fontSize: 12,
      },
      button: {
        flexDirection: "row" as const,
        alignItems: "center" as const,
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface2,
      },
      input: {
        color: colors.foreground,
        backgroundColor: colors.surface0,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        fontSize: 13,
      },
      skillRow: {
        paddingVertical: 8,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        gap: 4,
      },
    }),
    [colors, pad, layout.compact],
  );

  if (dashboard.isPending && !dashboard.data) {
    return <Loading />;
  }

  const data = dashboard.data;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.title}>{workspace?.name ?? "Workspace"}</Text>
            <Text style={styles.muted} numberOfLines={1}>
              {workspace?.directory ?? "No directory"}
              {workspace?.branch ? ` (${workspace.branch})` : ""}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh dashboard data"
            style={styles.button}
            onPress={() => void dashboard.refetch()}
          >
            <Icon name="RefreshCw" size={14} color={colors.foreground} />
            <Text style={{ color: colors.foreground, fontSize: 12, fontWeight: "600" }}>
              {dashboard.isFetching ? "Refreshing..." : "Refresh"}
            </Text>
          </Pressable>
        </View>

        {data ? (
          <View style={styles.wrapRow}>
            <StatusBadge
              label={`Plugins: ${data.pluginsEnabled ? "enabled" : "disabled"}`}
              tone={data.pluginsEnabled ? "success" : "warning"}
              colors={colors}
            />
            <StatusBadge
              label={`Bundled: ${data.bundled.totalSkills} skills (${data.bundled.autoSkills} auto, ${data.bundled.manualSkills} /manual)`}
              tone="muted"
              colors={colors}
            />
            <StatusBadge
              label={`AGENTS.md: ${data.bundled.agentsMdChars} chars`}
              tone="success"
              colors={colors}
            />
          </View>
        ) : null}
      </View>

      {settings.status === "ready" ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>aaxyat-paseo Behavior</Text>
          <View style={styles.wrapRow}>
            <StatusBadge
              label={`Inject AGENTS.md: ${settings.values.injectAgentsMd ? "on" : "off"}`}
              tone={settings.values.injectAgentsMd ? "success" : "muted"}
              colors={colors}
            />
            <StatusBadge
              label={`Skill tools: ${settings.values.attachSkillTools ? "on" : "off"}`}
              tone={settings.values.attachSkillTools ? "success" : "muted"}
              colors={colors}
            />
            <StatusBadge
              label={`Launch index: ${settings.values.injectSkillIndex ? "on" : "off"}`}
              tone={settings.values.injectSkillIndex ? "success" : "muted"}
              colors={colors}
            />
            <StatusBadge
              label={`Slash mode: ${settings.values.slashCommands}`}
              tone="muted"
              colors={colors}
            />
          </View>
        </View>
      ) : null}

      {dashboard.isError ? (
        <View style={styles.card}>
          <Text style={{ color: colors.statusDanger, fontSize: 13 }}>
            Failed to load environment data: {dashboard.error.message}
          </Text>
        </View>
      ) : null}

      {data ? (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Workspace & Global Files</Text>
            {data.workspaceFiles.length > 0 ? (
              <View style={styles.wrapRow}>
                {data.workspaceFiles.map((item) => (
                  <StatusBadge
                    key={item.name}
                    label={`${item.name}: ${item.exists ? "present" : "missing"}`}
                    tone={item.exists ? "success" : "muted"}
                    colors={colors}
                  />
                ))}
              </View>
            ) : null}
            <View style={{ gap: 4 }}>
              {data.globalInstructions.map((item) => (
                <View key={item.label} style={styles.rowBetween}>
                  <Text style={styles.body}>{item.label}</Text>
                  <Text
                    style={{
                      color: item.exists ? colors.statusSuccess : colors.foregroundMuted,
                      fontSize: 12,
                    }}
                  >
                    {item.exists ? `${item.bytes} B` : "not present"}
                  </Text>
                </View>
              ))}
            </View>
            <View style={styles.wrapRow}>
              {data.skillRoots.map((root) => (
                <StatusBadge
                  key={root.label}
                  label={`${root.label}: ${root.count}`}
                  tone={root.count > 0 ? "success" : "muted"}
                  colors={colors}
                />
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Durable Workspace (AGENTS.md §7)</Text>
              <StatusBadge
                label={data.durableWorkspace.exists ? "ready" : "missing"}
                tone={data.durableWorkspace.exists ? "success" : "warning"}
                colors={colors}
              />
            </View>
            <Text style={styles.muted}>{data.durableWorkspace.path}</Text>
            <View style={styles.wrapRow}>
              {data.durableWorkspace.dirs.map((dir) => (
                <StatusBadge
                  key={dir.name}
                  label={`${dir.name}/`}
                  tone={dir.exists ? "success" : "warning"}
                  colors={colors}
                />
              ))}
            </View>
            <Text style={styles.muted}>
              Helpers present:{" "}
              {data.durableWorkspace.helpersPresent.length > 0
                ? data.durableWorkspace.helpersPresent.join(", ")
                : "none"}{" "}
              (missing: {data.durableWorkspace.helpersMissing.length})
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Plugins & MCP Servers</Text>
            <View style={{ gap: 6 }}>
              {data.configuredPlugins.map((plugin) => (
                <View key={plugin.id} style={styles.rowBetween}>
                  <Text style={styles.body}>{plugin.id}</Text>
                  <StatusBadge
                    label={plugin.enabled ? "enabled" : "disabled"}
                    tone={plugin.enabled ? "success" : "muted"}
                    colors={colors}
                  />
                </View>
              ))}
              {data.mcpServers.map((mcp) => (
                <View key={`${mcp.source}:${mcp.name}`} style={styles.rowBetween}>
                  <Text style={styles.body}>MCP: {mcp.name}</Text>
                  <Text style={styles.muted}>{mcp.source}</Text>
                </View>
              ))}
            </View>
          </View>
        </>
      ) : null}

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Bundled Skills ({BUNDLED_SKILLS.length})</Text>
          {!skillFilter.trim() && BUNDLED_SKILLS.length > 20 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowAllSkills((prev) => !prev)}
            >
              <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "600" }}>
                {showAllSkills ? "Show top 20" : `Show all ${BUNDLED_SKILLS.length}`}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <TextInput
          style={styles.input}
          value={skillFilter}
          onChangeText={setSkillFilter}
          placeholder="Search bundled skills (e.g. unslop, tdd, caveman)..."
          placeholderTextColor={colors.foregroundMuted}
        />
        {filteredSkills.map((skill) => (
          <View key={skill.name} style={styles.skillRow}>
            <View style={styles.rowBetween}>
              <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: "600", flex: 1 }}>
                /{skill.slashName}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <StatusBadge
                  label={skill.disableModelInvocation ? "manual" : "auto"}
                  tone={skill.disableModelInvocation ? "warning" : "muted"}
                  colors={colors}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Copy /${skill.slashName}`}
                  style={styles.button}
                  onPress={async () => {
                    try {
                      await copyText(`/${skill.slashName} `);
                      toast.show(`Copied /${skill.slashName}`, { variant: "success" });
                    } catch {
                      toast.error("Unable to copy slash command");
                    }
                  }}
                >
                  <Icon name="Copy" size={12} color={colors.foreground} />
                </Pressable>
              </View>
            </View>
            <Text style={styles.muted}>{skill.description}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
