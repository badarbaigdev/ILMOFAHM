/**
 * Point the repository git hooks at apps/web/.husky (monorepo-style layout).
 * Runs on `npm install` via the package "prepare" script.
 */
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const huskyDir = join(appRoot, ".husky");

let gitRoot = appRoot;
for (;;) {
  if (existsSync(join(gitRoot, ".git"))) {
    break;
  }
  const parent = dirname(gitRoot);
  if (parent === gitRoot) {
    console.warn("husky: no .git directory found; skipping hook install");
    process.exit(0);
  }
  gitRoot = parent;
}

const hooksPath = relative(gitRoot, huskyDir).replace(/\\/g, "/");
execSync(`git config core.hooksPath "${hooksPath}"`, {
  cwd: gitRoot,
  stdio: "inherit",
});
