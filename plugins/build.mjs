// Общая сборка локальных плагинов: серверная часть (ESM для Quartz), стили, файлы для браузера.
import esbuild from "esbuild"
import fs from "node:fs"
import path from "node:path"

// Сниппеты и viz.css написаны под классы Obsidian; на сайте тему задаёт атрибут <html saved-theme>.
export const themeSelectors = (css) =>
  css
    .replaceAll("body.theme-light", ':root[saved-theme="light"] body')
    .replaceAll("body.theme-dark", ':root[saved-theme="dark"] body')
    .replaceAll(".theme-light", ':root[saved-theme="light"]')
    .replaceAll(".theme-dark", ':root[saved-theme="dark"]')

const cssAsText = {
  name: "css-as-text",
  setup(build) {
    build.onLoad({ filter: /\.css$/ }, async ({ path: file }) => ({
      contents: themeSelectors(await fs.promises.readFile(file, "utf8")),
      loader: "text",
    }))
  },
}

// import script from "./x.client.ts" → строка с готовым кодом для браузера
const clientAsText = {
  name: "client-as-text",
  setup(build) {
    build.onLoad({ filter: /\.client\.ts$/ }, async ({ path: file }) => {
      const out = await esbuild.build({
        entryPoints: [file],
        bundle: true,
        write: false,
        minify: true,
        format: "iife",
        target: "es2022",
        platform: "browser",
        metafile: true,
      })
      return {
        contents: out.outputFiles[0].text,
        loader: "text",
        watchFiles: Object.keys(out.metafile.inputs).map((f) => path.resolve(f)),
      }
    })
  },
}

export async function buildPlugin(dir, { entries, external = [] }) {
  const dist = path.join(dir, "dist")
  await esbuild.build({
    absWorkingDir: dir,
    entryPoints: entries,
    outdir: "dist",
    outbase: "src",
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node22",
    jsx: "automatic",
    jsxImportSource: "preact",
    packages: "external",
    external,
    plugins: [cssAsText, clientAsText],
    logLevel: "warning",
  })
  return dist
}
