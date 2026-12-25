// Последний шаг сборки: проверяет ссылки и картинки, печатает все замечания разом.
import fs from "node:fs"
import nodePath from "node:path"
import { fileURLToPath } from "node:url"
import type { Element, Root } from "hast"
import type { VFile } from "vfile"
import { visit } from "unist-util-visit"
import { issuesOf, type Issue } from "../../shared/issues"

type Content = [Root, VFile][]
type Ctx = { argv: { directory: string; output: string; serve?: boolean }; allSlugs: string[]; allFiles?: string[] }

const decode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}
const targetOf = (href: string, slug: string) => {
  const url = new URL(href, `https://site/${slug.split("/").map(encodeURIComponent).join("/")}`)
  return { slug: decode(url.pathname).replace(/^\//, "").replace(/\/$/, "/index") || "index", hash: decode(url.hash.slice(1)) }
}

/** Строка узла; если сборка её потеряла — ищем текст в исходнике. */
function lineFor(node: Element, file: VFile, needles: string[]): number | undefined {
  if (node.position) return node.position.start.line
  const lines = String(file.value).split("\n")
  for (const needle of needles) {
    const found = needle ? lines.findIndex((line) => line.includes(needle)) : -1
    if (found !== -1) return found + 1
  }
}

const textOf = (node: Element): string =>
  node.children.map((c) => (c.type === "text" ? c.value : c.type === "element" ? textOf(c) : "")).join("")

export function checkContent(ctx: Ctx, content: Content): { path: string; issue: Issue }[] {
  const ids = new Map<string, Set<string>>()
  for (const [tree, file] of content) {
    const set = new Set<string>()
    visit(tree, "element", (node) => {
      if (node.properties?.id) set.add(String(node.properties.id))
    })
    ids.set(String(file.data.slug), set)
  }

  const found: { path: string; issue: Issue }[] = []
  for (const [tree, file] of content) {
    const slug = String(file.data.slug)
    const path = `${ctx.argv.directory}/${file.data.relativePath}`
    const report = (level: Issue["level"], line: number | undefined, message: string) =>
      found.push({ path, issue: { level, line, message } })

    const missing = (node: Element, src: string) => {
      const name = src.split("/").at(-1)!
      report("error", lineFor(node, file, [name]), `вложение «${name}» не найдено, положи его рядом с предметом`)
    }

    for (const issue of issuesOf(file.data as never)) found.push({ path, issue })
    visit(tree, "element", (node) => {
      const props = node.properties ?? {}
      if (node.tagName === "a" && typeof props["data-slug"] === "string") {
        const classes = (props.className as string[]) ?? []
        const text = textOf(node)
        const target = String(props["data-slug"])
        const name = target.split("/").at(-1)!
        if (classes.includes("broken"))
          return void report("warn", lineFor(node, file, [text]), `ссылка «${text}»: такой заметки на сайте нет, показана текстом`)
        const { hash } = targetOf(String(props.href), slug)
        if (hash && ids.has(target) && !ids.get(target)!.has(hash))
          report("warn", lineFor(node, file, [text, text.split(" > ")[0]]), `ссылка «${text}»: в заметке «${name}» нет места «#${hash}»`)
      }
      // ![[картинка.png]], которой нет: Quartz ставит вместо неё заглушку
      if ([props.className].flat().includes("mod-empty-attachment"))
        return void missing(node, String(props.src ?? ""))
      if (node.tagName === "img" && typeof props.src === "string" && !/^(https?:|data:)/.test(props.src)) {
        const { slug: image } = targetOf(props.src, slug)
        if (ctx.allSlugs.includes(image)) return
        missing(node, image)
      }
    })
  }
  return found
}

export function StudReport() {
  return {
    name: "StudReport",
    async emit(ctx: Ctx, content: Content) {
      const found = checkContent(ctx, content)
      const place = (f: (typeof found)[number]) => `${f.path}${f.issue.line ? `:${f.issue.line}` : ""}`
      const errors = found.filter((f) => f.issue.level === "error")
      const warnings = found.filter((f) => f.issue.level === "warn")
      if (warnings.length) {
        console.warn(`\nПредупреждения (${warnings.length}):`)
        for (const f of warnings) console.warn(`  ${place(f)}\n    ${f.issue.message}`)
      }
      if (errors.length) {
        const print = () => {
          console.error(`\nОшибки (${errors.length}):`)
          for (const f of errors) console.error(`  ${place(f)}\n    ${f.issue.message}`)
        }
        if (ctx.argv.serve) print()
        else {
          // Не process.exit: иначе esbuild падает с простынёй текста поверх сообщения
          process.exitCode = 1
          process.once("exit", () => {
            print()
            console.error("\nСайт не собран: сначала исправь ошибки выше.")
          })
        }
      }
      // Значок сайта и картинка для ссылок в мессенджерах
      const brand = nodePath.join(nodePath.dirname(fileURLToPath(import.meta.url)), "brand")
      const out = nodePath.join(ctx.argv.output, "static")
      fs.mkdirSync(out, { recursive: true })
      return fs.readdirSync(brand).map((file) => {
        fs.copyFileSync(nodePath.join(brand, file), nodePath.join(out, file))
        return nodePath.join(out, file)
      })
    },
  }
}
