import { type PluginSurfaceProps, useSettings } from "@getpaseo/plugin/client";
import {
  Loading,
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
  useToast,
} from "@getpaseo/plugin/client/ui";
import { Text, View } from "react-native";
import { type AaxyatSettings, aaxyatSettings, aaxyatSettingsSchema } from "../shared/contracts";
import { BUNDLED_SKILLS } from "../shared/skills-catalog";

const SLASH_OPTIONS = [
  { label: `All bundled skills (${BUNDLED_SKILLS.length})`, value: "all" },
  { label: "Manual-only skills (disable-model-invocation)", value: "manual-only" },
  { label: "Disabled", value: "off" },
] as const;

export function AaxyatSettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const settings = useSettings(aaxyatSettings);
  const toast = useToast();

  if (settings.status === "loading") {
    return <Loading />;
  }

  if (settings.status !== "ready") {
    return (
      <View style={{ padding: layout.compact ? 16 : 24 }}>
        <Text style={{ color: theme.colors.foreground }}>
          Unable to load aaxyat-paseo settings: {settings.error}
        </Text>
      </View>
    );
  }

  const values = settings.values;
  const revision = settings.revision;

  async function savePatch(patch: Partial<AaxyatSettings>) {
    const parsed = aaxyatSettingsSchema.safeParse({ ...values, ...patch });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid setting");
      return;
    }
    const ok = await settings.save(parsed.data, revision);
    if (!ok && settings.saveError) {
      toast.error(settings.saveError);
    }
  }

  const manualCount = BUNDLED_SKILLS.filter((s) => s.disableModelInvocation).length;

  return (
    <View style={{ gap: 16 }}>
      <SettingsSection title="Base Instructions & Skills">
        <SettingsCard>
          <SettingsSwitch
            label="Inject global AGENTS.md"
            hint="Append your bundled AGENTS.md rules when opening interactive agent sessions."
            value={values.injectAgentsMd}
            disabled={settings.saving}
            onValueChange={(injectAgentsMd) => void savePatch({ injectAgentsMd })}
          />
          <SettingsSwitch
            label="Attach bundled skill tools"
            hint="Provide list_aaxyat_skills and read_aaxyat_skill tools to agents across providers."
            value={values.attachSkillTools}
            disabled={settings.saving}
            onValueChange={(attachSkillTools) => void savePatch({ attachSkillTools })}
          />
          <SettingsSwitch
            label="Include skill index in launch prompt"
            hint="Append a compact catalog of bundled skills so models know when to load them."
            value={values.injectSkillIndex}
            disabled={settings.saving}
            onValueChange={(injectSkillIndex) => void savePatch({ injectSkillIndex })}
          />
          <SettingsSelect
            label="Slash commands"
            hint="Control which bundled skills are active for /command invocation."
            value={values.slashCommands}
            options={SLASH_OPTIONS}
            disabled={settings.saving}
            onValueChange={(slashCommands) => void savePatch({ slashCommands })}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Bundled Inventory">
        <SettingsCard>
          <SettingsRow
            label="Bundled skills"
            hint={`${BUNDLED_SKILLS.length} total (${manualCount} marked disable-model-invocation, including unslop). Type /<skill-name> in any agent chat or /aaxyat-paseo to open these settings.`}
          />
        </SettingsCard>
      </SettingsSection>
    </View>
  );
}
