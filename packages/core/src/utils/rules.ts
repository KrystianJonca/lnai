import * as path from "node:path";

import type { MarkdownFile, RuleFrontmatter } from "../types/index";

/**
 * Extracts the base directory from a glob pattern.
 * E.g. "apps/cli/**\\/*.ts" -> "apps/cli"
 */
export function getDirFromGlob(glob: string): string {
  const wildcard = glob.search(/[*?]|\{.*,.*\}/);

  if (wildcard !== -1) {
    // A segment such as "Button*.tsx" is not a directory, so drop all of it
    const slash = glob.lastIndexOf("/", wildcard);
    return slash > 0 ? glob.slice(0, slash) : ".";
  }

  const dir = glob.replace(/\/$/, "");

  if (dir === glob) {
    const dirname = path.dirname(dir);
    return dirname === "." && !dir.includes("/") ? "." : dirname;
  }

  if (!dir) {
    return ".";
  }

  return dir;
}

export function groupRulesByDirectory(
  rules: MarkdownFile<RuleFrontmatter>[]
): Map<string, string[]> {
  const rulesMap = new Map<string, string[]>();
  const addedRules = new Map<string, Set<string>>(); // dir -> set of rule paths

  for (const rule of rules) {
    for (const pathGlob of rule.frontmatter.paths) {
      // An exclusion such as "!src/legacy/**" names no directory to write into
      if (pathGlob.startsWith("!")) {
        continue;
      }

      const dir = getDirFromGlob(pathGlob);

      if (!rulesMap.has(dir)) {
        rulesMap.set(dir, []);
        addedRules.set(dir, new Set());
      }

      // Skip if this rule was already added to this directory
      if (addedRules.get(dir)?.has(rule.path)) {
        continue;
      }

      addedRules.get(dir)?.add(rule.path);
      const content = `## ${rule.path}\n\n${rule.content}\n`;
      rulesMap.get(dir)?.push(content);
    }
  }

  return rulesMap;
}
