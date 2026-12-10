#!/usr/bin/env node
// Usage: migrations.mjs <migrations folder>
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { relative, resolve } from "node:path";

const dir = process.argv[2];
const stop = (message) => {
  console.error(`migrations: ${message}`);
  process.exit(2);
};
if (!dir || !existsSync(dir)) stop(`no migrations folder ${dir ?? ""}; name it as the step's argument`);
const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
let root;
try {
  root = git("rev-parse", "--show-toplevel");
} catch {
  stop("not in a git repository");
}
const folder = relative(root, resolve(dir)) || ".";
if (folder.startsWith("..")) stop(`${dir} is outside the repository`);
process.chdir(root);
let base;
for (const ref of ["origin/HEAD", "origin/main"]) {
  try {
    base = git("merge-base", "HEAD", ref);
    break;
  } catch {
    // try the next
  }
}
if (!base) stop("could not find origin's default branch to compare with");
const files = [
  ...git("diff", "--name-only", "--no-renames", "--diff-filter=AM", base, "--", folder).split("\n"),
  ...git("ls-files", "--others", "--exclude-standard", "--", folder).split("\n"),
].filter((f) => f && existsSync(f));

const bare = (s) =>
  s
    .replace(/\(.*$/, "")
    .replace(/["`[\]]/g, "")
    .toLowerCase()
    .split(".")
    .pop();

// Whether a statement drops, truncates, renames, retypes, or constrains what the file has not just created.
function removes(s, created) {
  let m = s.match(/^ALTER TABLE (?:IF EXISTS )?(?:ONLY )?(\S+) (.*)$/i);
  if (m)
    return (
      !created.has(bare(m[1])) &&
      /(?:^|,)\s*(?:DROP|RENAME|ALTER (?:COLUMN )?\S+ (?:SET DATA TYPE|TYPE|SET NOT NULL|DROP DEFAULT)|ADD (?:CONSTRAINT|UNIQUE|PRIMARY KEY|FOREIGN KEY|CHECK|EXCLUDE))\b/i.test(
        m[2],
      )
    );
  if ((m = s.match(/^CREATE UNIQUE INDEX .*?\bON (?:ONLY )?(\S+)/i))) return !created.has(bare(m[1]));
  if ((m = s.match(/^DROP (?:POLICY|TRIGGER|RULE) .*?\bON (?:ONLY )?(\S+)/i))) return !created.has(bare(m[1]));
  if (
    (m = s.match(/^(?:DROP TABLE (?:IF EXISTS )?|TRUNCATE (?:TABLE )?(?:ONLY )?)([^\s,]+)(?: (?:CASCADE|RESTRICT))?$/i))
  )
    return !created.has(bare(m[1]));
  return /^(?:DROP|TRUNCATE)\b|^ALTER \w+.*\b(?:RENAME|DROP)\b/i.test(s);
}

let failed = 0;
for (const f of files) {
  const text = readFileSync(f, "utf8");
  if (/^--\s*removes:/i.test(text)) continue;
  const statements = text
    .replace(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\//g, (t) => (t[0] === "'" ? "''" : " "))
    .split(";")
    .map((s) => s.replace(/\s+/g, " ").trim());
  const created = new Set();
  for (const s of statements) {
    if (removes(s, created)) {
      console.log(`${f}: ${s}`);
      failed++;
    }
    const m = s.match(/^CREATE (?:TEMP |TEMPORARY |UNLOGGED )?TABLE (?!IF NOT EXISTS)(\S+)/i);
    if (m) created.add(bare(m[1]));
  }
}
if (failed) {
  console.log(
    `\nmigrations: a migration only adds; one that removes or constrains starts with a line "-- removes: <what and why>"`,
  );
  process.exit(1);
}
console.log(`migrations: ${files.length} changed file(s) only add, or say what they remove`);
