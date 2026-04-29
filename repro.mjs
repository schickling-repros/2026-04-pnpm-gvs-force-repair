import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const rootDir = dirname(fileURLToPath(import.meta.url))
const tmpDir = join(rootDir, ".repro-tmp")
const consumerDir = join(tmpDir, "consumer")
const pnpm = ["pnpm@11.0.0"]
const packageName = "@testing-library/svelte"
const packageVersion = "5.3.1"
const runtimeExportPath = "src/vitest.js"

const run = (args, options = {}) =>
  execFileSync("corepack", [...pnpm, ...args], {
    cwd: options.cwd ?? rootDir,
    encoding: "utf8",
    stdio: options.stdio ?? "pipe",
  })

const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, undefined, 2)}\n`)

rmSync(tmpDir, { force: true, recursive: true })
mkdirSync(consumerDir, { recursive: true })

writeJson(join(consumerDir, "package.json"), {
  name: "consumer",
  private: true,
  type: "module",
  dependencies: {
    [packageName]: packageVersion,
    svelte: "5.39.6",
    vite: "7.3.2",
    vitest: "4.0.15",
  },
})
writeFileSync(
  join(consumerDir, "pnpm-workspace.yaml"),
  [
    "packages:",
    "  - .",
    "enableGlobalVirtualStore: true",
    "storeDir: .pnpm-store",
    "",
  ].join("\n"),
)

run(["install", "--ignore-scripts"], { cwd: consumerDir, stdio: "inherit" })

const projectedPackageDir = realpathSync(join(consumerDir, "node_modules", packageName))
const projectedRuntimeFile = join(projectedPackageDir, runtimeExportPath)

console.log(`\nProjected package directory:\n${projectedPackageDir}`)
console.log(`Runtime export exists after initial install: ${existsSync(projectedRuntimeFile)}`)
console.log(`Uses global virtual store links projection: ${projectedPackageDir.includes("/.pnpm-store/v11/links/")}`)

rmSync(projectedRuntimeFile)
console.log(`Runtime export exists after simulated partial GVS projection: ${existsSync(projectedRuntimeFile)}`)

run(["install", "--force", "--ignore-scripts"], { cwd: consumerDir, stdio: "inherit" })
const restoredByForce = existsSync(projectedRuntimeFile)
console.log(`Runtime export restored by pnpm install --force: ${restoredByForce}`)

rmSync(join(consumerDir, "node_modules"), { force: true, recursive: true })
rmSync(join(consumerDir, ".pnpm-store/v11/links"), { force: true, recursive: true })
run(["install", "--force", "--ignore-scripts"], { cwd: consumerDir, stdio: "inherit" })

const freshProjectedPackageDir = realpathSync(join(consumerDir, "node_modules", packageName))
const restoredAfterLinksPurge = existsSync(join(freshProjectedPackageDir, runtimeExportPath))
console.log(`Runtime export restored after deleting .pnpm-store/v11/links: ${restoredAfterLinksPurge}`)

if (restoredByForce || !restoredAfterLinksPurge || !projectedPackageDir.includes("/.pnpm-store/v11/links/")) {
  process.exitCode = 1
}
