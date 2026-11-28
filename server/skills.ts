import type { RpcInput } from "@getpaseo/plugin";
import { defineAgentTool } from "@getpaseo/plugin/server";
import { z } from "zod";
import type { getSkillContentRpc } from "../shared/contracts";
import { BUNDLED_SKILLS } from "../shared/skills-catalog";
import { BUNDLED_AGENTS_MD, BUNDLED_SKILL_BODIES } from "./bundled-content";

const SKILL_BY_SLASH = new Map(BUNDLED_SKILLS.map((skill) => [skill.slashName, skill]));
const SKILL_BY_LOWER = new Map(BUNDLED_SKILLS.map((skill) => [skill.name.toLowerCase(), skill]));

export function findSkillContent(rawName: string): { found: boolean; name: string; content: string } {
  const trimmed = rawName.trim();
  const exact = BUNDLED_SKILL_BODIES[trimmed];
  if (exact) {
    return { found: true, name: trimmed, content: exact };
  }
  const bySlash = SKILL_BY_SLASH.get(trimmed.toLowerCase());
  if (bySlash && BUNDLED_SKILL_BODIES[bySlash.name]) {
    return { found: true, name: bySlash.name, content: BUNDLED_SKILL_BODIES[bySlash.name] };
  }
  const byLower = SKILL_BY_LOWER.get(trimmed.toLowerCase());
  if (byLower && BUNDLED_SKILL_BODIES[byLower.name]) {
    return { found: true, name: byLower.name, content: BUNDLED_SKILL_BODIES[byLower.name] };
  }
  return { found: false, name: trimmed, content: "" };
}

export async function getSkillContent({ name }: RpcInput<typeof getSkillContentRpc>) {
  return findSkillContent(name);
}

export function buildAgentsMdPrompt(): string {
  return BUNDLED_AGENTS_MD.trim();
}

export function buildSkillIndexPrompt(): string {
  const autoSkills = BUNDLED_SKILLS.filter((s) => !s.disableModelInvocation)
    .map((s) => `- ${s.name}: ${s.description}`)
    .join("\n");
  const manualSkills = BUNDLED_SKILLS.filter((s) => s.disableModelInvocation)
    .map((s) => s.slashName)
    .join(", ");

  return [
    `Bundled skills (${BUNDLED_SKILLS.length} total) are available via read_aaxyat_skill and list_aaxyat_skills.`,
    "Model-invocable skills:",
    autoSkills,
    `Manual /slash skills (load only when asked): ${manualSkills}`,
  ].join("\n");
}

export const listSkillsTool = defineAgentTool({
  name: "list_aaxyat_skills",
  title: "List bundled skills",
  description: "List bundled skills in aaxyat-paseo, optionally filtered by substring.",
  input: z.object({
    query: z.string().optional().describe("Optional substring filter for name or description."),
  }),
  async execute({ query }) {
    const q = query?.trim().toLowerCase() ?? "";
    const matches = BUNDLED_SKILLS.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.slashName.includes(q) ||
        s.description.toLowerCase().includes(q),
    );
    const lines = matches.map(
      (s) => `${s.name}${s.disableModelInvocation ? " [manual]" : ""}: ${s.description}`,
    );
    return {
      text: lines.length > 0 ? lines.join("\n") : `No bundled skills matched "${query ?? ""}".`,
      structuredContent: { count: matches.length, skills: matches },
    };
  },
});

export const readSkillTool = defineAgentTool({
  name: "read_aaxyat_skill",
  title: "Read bundled skill",
  description: "Read the full SKILL.md instructions for any bundled skill (e.g. unslop, architect, tdd).",
  input: z.object({
    name: z.string().min(1).describe("Skill name or slash name."),
  }),
  async execute({ name }) {
    const res = findSkillContent(name);
    if (!res.found) {
      return {
        isError: true,
        text: `Bundled skill "${name}" was not found. Call list_aaxyat_skills to inspect valid names.`,
      };
    }
    return {
      text: res.content,
      structuredContent: { name: res.name },
    };
  },
});
