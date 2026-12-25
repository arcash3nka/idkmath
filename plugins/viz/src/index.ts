import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { Root } from "mdast"
import type { VFile } from "vfile"
import { visit } from "unist-util-visit"
import { parse } from "yaml"
import { addIssue } from "../../shared/issues"
import { framesHtml } from "./frames-html"
import client from "./mount.client.ts"

const dist = path.dirname(fileURLToPath(import.meta.url))
const kinds: string[] = JSON.parse(fs.readFileSync(path.join(dist, "kinds.json"), "utf8"))

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Текст блока → спека плеера; в сообщении об ошибке — что не так. */
export function parseSpec(source: string): Record<string, unknown> {
  const spec = parse(source) ?? {}
  if (typeof spec !== "object" || Array.isArray(spec))
    throw new Error("нужны строки «имя: значение», первая — вид (sort: merge)")
  const kind = Object.keys(spec)[0]
  if (!kind) throw new Error("блок пустой")
  if (!kinds.includes(kind)) throw new Error(`неизвестный вид «${kind}», есть: ${kinds.join(", ")}`)
  if (kind === "frames") spec.html = framesHtml(spec.frames)
  return spec
}

export default function Viz() {
  return {
    name: "Viz",
    markdownPlugins: () => [
      () => (tree: Root, file: VFile) => {
        visit(tree, "code", (node, index, parent) => {
          if (node.lang !== "viz" || !parent || index === undefined) return
          let value: string
          try {
            const spec = parseSpec(node.value)
            value =
              `<div class="viz" data-viz="${escape(JSON.stringify(spec))}"></div>`
          } catch (err) {
            const message = (err as Error).message.split("\n")[0]
            addIssue(file as never, {
              level: "warn",
              line: node.position?.start.line,
              message: `блок viz: ${message}`,
            })
            value = `<div class="viz-error">Рисунок не построен: ${escape(message)}</div>`
          }
          parent.children[index] = { type: "html", value, position: node.position }
        })
      },
    ],
    externalResources: () => ({
      css: [{ content: css, inline: true }],
      js: [{ script: client, loadTime: "afterDOMReady", contentType: "inline" }],
      assets: [{ from: path.join(dist, "browser"), to: "viz" }],
    }),
  }
}

// Место под плеер держится сразу, чтобы страница не прыгала; стиль самого плеера грузится с ним.
const css = `
.viz { min-height: 260px; margin: 1.75rem 0; }
.viz.is-ready { min-height: 0; }
@media (scripting: none) { .viz { min-height: 0; } .viz::before { content: "Здесь интерактивный рисунок, ему нужен JavaScript."; color: var(--ink-2); } }
.viz-error { margin: 1.75rem 0; padding: .9rem 1.1rem; border: 1px solid var(--line); border-radius: 10px; color: var(--bad); }
`
