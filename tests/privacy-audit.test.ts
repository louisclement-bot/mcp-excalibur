import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(process.cwd());

const FORBIDDEN_PATTERNS = [
  "davidassurances",
  "cdavid@",
  "sdanel@",
  "432695294",
  "olivier.clin",
  "/Users/louis-clement",
];

const EXPECTED_SKILLS = [
  "excalibur-onboarding-cabinet",
  "excalibur-synthese-client",
  "excalibur-analyse-avis-echeance",
  "excalibur-gestion-sinistres",
  "excalibur-suivi-impayes-quittances",
  "excalibur-preparation-renouvellement",
  "webotit-accompagnement-ia-courtier",
];

function collectFiles(entryPath: string, out: string[] = []): string[] {
  if (!existsSync(entryPath)) return out;
  const rel = relative(ROOT, entryPath).replaceAll("\\", "/");
  if (rel === "docs/source" || rel.startsWith("docs/source/")) {
    return out;
  }
  const st = statSync(entryPath);
  if (st.isDirectory()) {
    for (const child of readdirSync(entryPath)) {
      collectFiles(join(entryPath, child), out);
    }
  } else if (st.isFile()) {
    out.push(entryPath);
  }
  return out;
}

describe("Open-source privacy & skills audit", () => {
  it("contains zero personal, client, or proprietary vendor identifiers across source and doc files", () => {
    const targets = [
      "src",
      "api",
      "scripts",
      "skills",
      "docs",
      "examples",
      "README.md",
      "DESIGN.md",
      ".gitignore",
    ];
    const files = targets.flatMap((t) => collectFiles(join(ROOT, t)));
    expect(files.length).toBeGreaterThan(10);

    const violations: Array<{ file: string; pattern: string }> = [];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      const lower = content.toLowerCase();
      for (const pattern of FORBIDDEN_PATTERNS) {
        if (lower.includes(pattern.toLowerCase())) {
          violations.push({
            file: relative(ROOT, file).replaceAll("\\", "/"),
            pattern,
          });
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("excludes docs/source PDFs in .gitignore", () => {
    const gitignore = readFileSync(join(ROOT, ".gitignore"), "utf8");
    const excludesSource =
      gitignore.includes("docs/source/") || gitignore.includes("docs/source/*.pdf");
    expect(excludesSource).toBe(true);
  });

  it("includes all 7 brokerage skills with valid YAML frontmatter and Webotit links", () => {
    for (const skill of EXPECTED_SKILLS) {
      const skillPath = join(ROOT, "skills", skill, "SKILL.md");
      expect(existsSync(skillPath), `Missing ${skillPath}`).toBe(true);
      const md = readFileSync(skillPath, "utf8");
      expect(md.startsWith("---\n")).toBe(true);
      const endFrontmatter = md.indexOf("\n---", 4);
      expect(endFrontmatter).toBeGreaterThan(4);
      const frontmatter = md.slice(4, endFrontmatter);
      expect(frontmatter).toMatch(/^name:\s*\S+/m);
      expect(frontmatter).toMatch(/^description:\s*\S+/m);
      expect(md).toContain("https://calendly.com/webotit-ai/conseiller-webotit");
      expect(md).toContain("https://www.webotit.ai");
    }
  });
});
