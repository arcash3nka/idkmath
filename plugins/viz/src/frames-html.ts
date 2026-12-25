import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { unified } from "unified"
import { toHtml } from "hast-util-to-html"
import { renderMath } from "../../shared/math"

const markdown = unified().use(remarkParse).use(remarkRehype)

/** Шаг «доски»: markdown, ==выделение== и формулы → HTML. */
function stepHtml(source: string): string {
  const math: string[] = []
  const keep = (tex: string, display: boolean) => {
    math.push(renderMath(tex, display).html)
    return `\uE000${math.length - 1}\uE001`
  }
  const text = source
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => keep(tex, true))
    .replace(/\$([^$\n]+)\$/g, (_, tex) => keep(tex, false))
  return toHtml(markdown.runSync(markdown.parse(text)) as never)
    .replace(/==(.+?)==/g, "<mark>$1</mark>")
    .replace(/\uE000(\d+)\uE001/g, (_, i) => math[Number(i)])
}

export function framesHtml(frames: unknown): Record<string, string> {
  if (!Array.isArray(frames)) throw new Error("frames: нужен список шагов")
  const html: Record<string, string> = {}
  for (const frame of frames) {
    const show = frame && typeof frame === "object" ? (frame as { show?: unknown }).show : frame
    if (show !== undefined && show !== null) html[String(show)] = stepHtml(String(show))
  }
  return html
}
