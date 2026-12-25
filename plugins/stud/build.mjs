import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import { buildPlugin } from "../build.mjs"

const dir = path.dirname(fileURLToPath(import.meta.url))
const dist = await buildPlugin(dir, { entries: ["src/index.ts", "src/frames/index.tsx"] })

// Стили и шрифты формул отдаёт сам сайт, без CDN
const resolve = createRequire(import.meta.url).resolve
const katex = path.dirname(resolve("katex/package.json"))
fs.mkdirSync(path.join(dist, "katex/fonts"), { recursive: true })
fs.copyFileSync(path.join(katex, "dist/katex.min.css"), path.join(dist, "katex/katex.min.css"))
for (const font of fs.readdirSync(path.join(katex, "dist/fonts")).filter((f) => f.endsWith(".woff2")))
  fs.copyFileSync(path.join(katex, "dist/fonts", font), path.join(dist, "katex/fonts", font))

fs.cpSync(path.join(dir, "src/brand"), path.join(dist, "brand"), { recursive: true })

// Шрифты сайта тоже свои: сборке не нужна сеть
const fontsOut = path.join(dist, "fonts")
fs.mkdirSync(path.join(fontsOut, "files"), { recursive: true })
let css = ""
for (const [name, family] of [
  ["golos-text", "Golos Text"],
  ["jetbrains-mono", "JetBrains Mono"],
]) {
  const from = path.dirname(resolve(`@fontsource-variable/${name}/package.json`))
  css += fs.readFileSync(path.join(from, "wght.css"), "utf8").replaceAll(`${family} Variable`, family)
  for (const file of fs.readdirSync(path.join(from, "files")).filter((f) => f.endsWith("-normal.woff2")))
    fs.copyFileSync(path.join(from, "files", file), path.join(fontsOut, "files", file))
}
fs.writeFileSync(path.join(fontsOut, "fonts.css"), css)
