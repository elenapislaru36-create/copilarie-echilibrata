// Publică site-ul pe GitHub Pages (ramura gh-pages).
// Folosire: npm run deploy:pages
// 1) export static cu GITHUB_PAGES=1 în out/
// 2) out/ devine conținutul ramurii gh-pages, împins forțat pe origin.
import { execSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const out = join(root, "out");
const run = (cmd, cwd = root, env = process.env) =>
  execSync(cmd, { cwd, env, stdio: "inherit" });

if (existsSync(out)) rmSync(out, { recursive: true, force: true });
run("npx next build", root, { ...process.env, GITHUB_PAGES: "1" });

// fără .nojekyll, GitHub Pages ignoră folderul _next/
writeFileSync(join(out, ".nojekyll"), "");

const remote = execSync("git remote get-url origin", { cwd: root }).toString().trim();
const sha = execSync("git rev-parse --short HEAD", { cwd: root }).toString().trim();
const name = execSync("git config user.name", { cwd: root }).toString().trim();

run("git init -q -b gh-pages", out);
run(`git -c user.name="${name}" -c user.email="" add -A`, out);
run(`git -c user.name="${name}" -c user.email="" commit -q -m "Publicare GitHub Pages din ${sha}"`, out);
run(`git push -f -q "${remote}" gh-pages`, out);
rmSync(join(out, ".git"), { recursive: true, force: true });

console.log("\nPublicat pe ramura gh-pages.");
