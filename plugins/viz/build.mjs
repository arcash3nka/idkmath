import esbuild from "esbuild"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { buildPlugin, themeSelectors } from "../build.mjs"

const dir = path.dirname(fileURLToPath(import.meta.url))
const kindFiles = fs.readdirSync(path.join(dir, "src/engine/kinds")).filter((f) => f.endsWith(".js"))
const kinds = kindFiles.map((f) => f.replace(/\.js$/, "")).sort()

// Список видов берётся из папки: положил kinds/новый.js — он появился и в проверке, и в браузере.
const kindList = {
  name: "kind-list",
  setup(build) {
    build.onResolve({ filter: /^virtual:kinds$/ }, () => ({ path: "kinds", namespace: "virtual" }))
    build.onLoad({ filter: /.*/, namespace: "virtual" }, () => ({
      resolveDir: path.join(dir, "src"),
      contents: `export const kinds = {${kinds
        .map((k) => `${JSON.stringify(k)}: () => import("./engine/kinds/${k}.js")`)
        .join(",")}}`,
    }))
  },
}

const dist = await buildPlugin(dir, { entries: ["src/index.ts"] })
fs.writeFileSync(path.join(dist, "kinds.json"), JSON.stringify(kinds))

// Браузерная часть: ядро отдельно, каждый вид отдельно, three.js только для surface.
await esbuild.build({
  absWorkingDir: dir,
  entryPoints: { player: "src/render-player.js" },
  outdir: "dist/browser",
  bundle: true,
  splitting: true,
  chunkNames: "[name]",
  minify: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  loader: { ".cjs": "js" },
  inject: ["src/engine-globals.js"],
  plugins: [kindList],
  logLevel: "warning",
})

const css = ["src/engine/viz.css", "src/site.css"].map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
const { code } = await esbuild.transform(themeSelectors(css.join("\n")), { loader: "css", minify: true })
fs.writeFileSync(path.join(dist, "browser/player.css"), code)
