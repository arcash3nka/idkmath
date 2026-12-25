import path from "node:path"
import { fileURLToPath } from "node:url"
import type { Element, ElementContent, Root as HtmlRoot } from "hast"
import type { Root as MdRoot } from "mdast"
import type { VFile } from "vfile"
import { fromHtml } from "hast-util-from-html"
import { toHtml } from "hast-util-to-html"
import { toText } from "hast-util-to-text"
import { SKIP, visit } from "unist-util-visit"
import { addIssue } from "../../shared/issues"
import { renderMath } from "../../shared/math"
import { parseNoteName } from "./note-name"
import { h } from "preact"
import { EXAM_FOLDER, EXAM_TITLE, relative, type StudData, type TocItem } from "./notes"
import { styles } from "./styles"
import client from "./client/site.client.ts"

const dist = path.dirname(fileURLToPath(import.meta.url))

const classesOf = (node: Element): string[] => {
  const value = node.properties?.className
  return Array.isArray(value) ? value.map(String) : typeof value === "string" ? value.split(" ") : []
}
const lineOf = (node: { position?: { start: { line: number } } }) => node.position?.start.line

const inlineMath = (text: string) =>
  text
    .split(/\$([^$]+)\$/)
    .map((part, i) =>
      i % 2 ? renderMath(part, false).html : part.replace(/&/g, "&amp;").replace(/</g, "&lt;"),
    )
    .join("")

/** Блоки dataviewjs и dataview живут только в Obsidian. Шапку конспекта рисует сам сайт. */
function dropDataview(tree: MdRoot, file: VFile) {
  visit(tree, "code", (node, index, parent) => {
    if (!parent || index === undefined || !/^dataview(js)?$/.test(node.lang ?? "")) return
    if (!/dv\.view\(["'][^"']*\/(conspect-head|zd|note-head)["']\)/.test(node.value))
      addIssue(file as never, {
        level: "warn",
        line: lineOf(node),
        message: "запрос dataview на сайте не работает, блок пропущен",
      })
    parent.children.splice(index, 1)
    return [SKIP, index]
  })
}

/** Исходный текст узлов без разметки, но с формулами в $…$. */
function sourceOf(nodes: { position?: any }[], file: VFile): string {
  const start = nodes[0]?.position?.start.offset
  const end = nodes.at(-1)?.position?.end.offset
  if (start === undefined || end === undefined) return ""
  return String(file.value).slice(start, end).replace(/<[^>]+>|\*\*|`/g, "").trim()
}

/** «> **Вопрос 28.** Описание алгоритма. В файле разобрано…» → «Описание алгоритма.» */
export const questionOf = (source: string): string | undefined =>
  source.match(/^>\s*\*\*Вопрос \d+\.\*\*\s*(.+?\.)(?=\s|$)/m)?.[1]

function describe(tree: MdRoot, file: VFile) {
  const data = file.data as Record<string, any>
  const relativePath = String(data.relativePath).normalize("NFC")
  const parts = relativePath.split("/")
  const subject = parts.length > 1 ? parts[0] : undefined
  const stem = parts.at(-1)!.replace(/\.md$/, "")
  const name = parseNoteName(stem, subject)
  const inExam = parts.length === 3 && parts[1] === EXAM_FOLDER
  const props = (data.frontmatter ??= {})
  const ownTitle = props.title && props.title !== file.stem

  // Первый заголовок «# …» и есть название: показываем его один раз, в шапке.
  const first = tree.children.findIndex((node) => node.type !== "yaml")
  const heading = tree.children[first]
  let title = ownTitle ? String(props.title) : stem === "index" ? "" : name.title
  if (heading?.type === "heading" && heading.depth === 1) {
    if (!ownTitle) title = sourceOf(heading.children, file) || title
    tree.children.splice(first, 1)
  }
  props.title = title.replace(/\$/g, "") || (inExam ? EXAM_TITLE : (subject ?? "Конспекты"))

  const text = (value: unknown) => (value === undefined || value === null ? undefined : String(value))
  const order = props.order === undefined || props.order === null ? undefined : Number(props.order)
  if (Number.isNaN(order))
    addIssue(file as never, { level: "warn", line: 1, message: `order: «${props.order}» — не число` })
  if (!subject && stem !== "index")
    addIssue(file as never, { level: "warn", message: "заметка лежит вне папки предмета и нигде не показана" })
  data.stud = {
    key: relativePath.replace(/\.md$/, ""),
    subject,
    kind: name.kind,
    number: name.number,
    order: Number.isNaN(order) ? undefined : order,
    titleHtml: inlineMath(title || props.title),
    chapter: text(props["Глава"]),
    exam: inExam && stem !== "index",
    section: text(props["Раздел"]),
    question: inExam ? questionOf(String(file.value)) : undefined,
    date: text(props["Дата"]),
    toc: [],
  } satisfies StudData
}

function mathToHtml(tree: HtmlRoot, file: VFile) {
  visit(tree, "element", (node, index, parent) => {
    const code = node.tagName === "pre" ? (node.children[0] as Element) : node
    if (code?.type !== "element" || code.tagName !== "code" || !parent || index === undefined) return
    const classes = classesOf(code)
    const display = classes.includes("math-display")
    if (!display && !classes.includes("math-inline")) return
    const { html, error } = renderMath(toText(code, { whitespace: "pre" }), display)
    if (error)
      addIssue(file as never, { level: "warn", line: lineOf(node) ?? lineOf(code), message: `формула: ${error}` })
    const rendered = fromHtml(html, { fragment: true }).children as ElementContent[]
    if (display) {
      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["math-block"] },
        children: rendered,
      }
      return SKIP
    }
    // Знак препинания после короткой формулы не отрывается на новую строку
    const next = parent.children[index + 1]
    const mark = next?.type === "text" ? next.value.match(/^[.,;:!?)»]+/)?.[0] : undefined
    if (mark && next.type === "text" && toText(code).length < 24) {
      next.value = next.value.slice(mark.length)
      rendered.push({ type: "text", value: mark })
      parent.children[index] = {
        type: "element",
        tagName: "span",
        properties: { className: ["nobr"] },
        children: rendered,
      }
    } else parent.children[index] = rendered[0]
    return SKIP
  })
}

/** Широкий рисунок на телефоне прокручивается, а не сжимается до нечитаемых подписей. */
function wrapDrawings(tree: HtmlRoot) {
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName !== "svg" || !parent || index === undefined) return
    const { width, viewBox } = node.properties as Record<string, unknown>
    const natural = Number(width) || Number(String(viewBox ?? "").split(/[\s,]+/)[2])
    if (!natural || natural < 60) return SKIP
    node.properties.style = `${node.properties.style ?? ""};min-width:${Math.round(natural * 0.8)}px`
    parent.children[index] = {
      type: "element",
      tagName: "div",
      properties: { className: ["drawing"] },
      children: [node],
    }
    return SKIP
  })
}

/** Значки у заголовков из Obsidian сайту не нужны, галочки показываются как в файле. */
function tidy(tree: HtmlRoot) {
  visit(tree, "element", (node, index, parent) => {
    const extra = node.properties.role === "anchor" || classesOf(node).includes("heading-collapse-indicator")
    if (extra && parent && index !== undefined) {
      parent.children.splice(index, 1)
      return [SKIP, index]
    }
    if (node.tagName === "input" && node.properties.type === "checkbox") node.properties.disabled = true
  })
}

const headingHtml = (heading: Element): string => {
  const copy = structuredClone(heading)
  visit(copy, "element", (node, index, parent) => {
    if (!parent || index === undefined) return
    if (node.tagName === "a") {
      parent.children.splice(index, 1, ...node.children)
      return [SKIP, index]
    }
  })
  return toHtml(copy.children).trim()
}

/** Два уровня: разделы и всё, что внутри них (определения, теоремы, примеры). */
function buildToc(tree: HtmlRoot): TocItem[] {
  const headings: { level: number; id: string; html: string }[] = []
  visit(tree, "element", (node) => {
    if (/^h[1-6]$/.test(node.tagName) && node.properties.id)
      headings.push({
        level: Number(node.tagName[1]),
        id: String(node.properties.id),
        html: headingHtml(node),
      })
  })
  const top = Math.min(...headings.map((h) => h.level))
  const toc: TocItem[] = []
  for (const { level, id, html } of headings) {
    if (level === top || !toc.length) toc.push({ id, html, children: [] })
    else toc.at(-1)!.children.push({ id, html })
  }
  return toc
}

export function StudContent() {
  return {
    name: "StudContent",
    markdownPlugins: () => [
      () => (tree: MdRoot, file: VFile) => {
        dropDataview(tree, file)
        describe(tree, file)
      },
    ],
    htmlPlugins: () => [
      () => (tree: HtmlRoot, file: VFile) => {
        const data = file.data as Record<string, any>
        tidy(tree)
        wrapDrawings(tree) // до формул: у KaTeX внутри свои svg
        mathToHtml(tree, file)
        data.stud.toc = buildToc(tree)
      },
    ],
    // Ссылка на то, чего на сайте нет, становится обычным текстом
    renderTransforms: () => ({
      after: [
        (tree: HtmlRoot) =>
          visit(tree, "element", (node) => {
            if (node.tagName !== "a" || !classesOf(node).includes("broken")) return
            node.tagName = "span"
            node.properties = { className: ["link-gone"], title: "Этой заметки на сайте нет" }
          }),
      ],
    }),
    externalResources: () => ({
      css: [{ content: styles, inline: true }],
      js: [{ script: client, loadTime: "afterDOMReady", contentType: "inline" }],
      additionalHead: ["fonts/fonts.css", "katex/katex.min.css"].map((file) => (page: { slug?: string }) =>
        h("link", {
          rel: "stylesheet",
          href: relative(page.slug ?? "index", `static/plugins/${file}`),
          "data-persist": true,
        }),
      ),
      assets: ["fonts", "katex"].map((name) => ({ from: path.join(dist, name), to: name })),
    }),
  }
}
