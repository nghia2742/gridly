/* global console, fetch, process, URL */
// Publishes the packed packages to npm. Run by .github/workflows/publish.yml:
//   node scripts/publish-packages.mjs <folder with the .tgz files> [--dry-run] [--allow-published]
// A version that is already on npm is skipped, so a run that failed halfway can be started again.
// When all of them are there, the run fails, unless --allow-published says that is fine.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const [folder, ...flags] = process.argv.slice(2);
const dryRun = flags.includes("--dry-run");
const allowPublished = flags.includes("--allow-published");

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!folder || flags.some((flag) => !["--dry-run", "--allow-published"].includes(flag))) {
  fail("Usage: node scripts/publish-packages.mjs <tarball folder> [--dry-run] [--allow-published]");
}

// @niano/gridly depends on core, so core goes first.
const packages = ["core", "themes", "react"].map((dir) => {
  const { name, version } = JSON.parse(
    readFileSync(join(root, "packages", dir, "package.json"), "utf8"),
  );
  const tarball = resolve(folder, `${name.replace("@", "").replace("/", "-")}-${version}.tgz`);
  if (!existsSync(tarball)) fail(`Missing ${tarball}`);
  return { name, version, tarball };
});

const versions = new Set(packages.map(({ version }) => version));
if (versions.size > 1) fail(`The packages have different versions: ${[...versions].join(", ")}`);

async function isPublished({ name, version }) {
  const url = `https://registry.npmjs.org/${name.replace("/", "%2f")}/${version}`;
  const response = await fetch(url);
  if (response.status === 404) return false;
  if (response.ok) return true;
  return fail(`npm answered ${response.status} for ${url}`);
}

const pending = [];
for (const pkg of packages) {
  if (await isPublished(pkg))
    console.log(`${pkg.name}@${pkg.version} is already on npm, skipping.`);
  else pending.push(pkg);
}

if (pending.length === 0) {
  const message = `Nothing to publish: ${[...versions][0]} is already on npm. Raise the version first.`;
  if (!dryRun && !allowPublished) fail(message);
  // Shown on the summary page of the GitHub Actions run.
  console.log(`::notice::${message}`);
}

for (const { name, version, tarball } of pending) {
  console.log(`${dryRun ? "Dry run for" : "Publishing"} ${name}@${version}`);
  const args = ["publish", tarball, "--access", "public", ...(dryRun ? ["--dry-run"] : [])];
  const { status } = spawnSync("npm", args, { stdio: "inherit" });
  if (status !== 0) fail(`npm publish failed for ${name}@${version}`);
}
