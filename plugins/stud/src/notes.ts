// Что сайт знает о заметках и предметах. Всё берётся из путей и свойств файлов.
import { KINDS } from "./note-name"

export type TocItem = { id: string; html: string; children: { id: string; html: string }[] }

export type StudData = {
  /** путь заметки без .md — ключ прогресса */
  key: string
  subject?: string
  kind?: string
  number?: number
  order?: number
  titleHtml: string
  chapter?: string
  date?: string
  toc: TocItem[]
}

export type PageData = {
  slug: string
  relativePath?: string
  frontmatter?: { title?: string; [key: string]: unknown }
  dates?: { modified?: Date | string; created?: Date | string }
  links?: string[]
  stud?: StudData
}

export type Subject = { folder: string; slug: string; title: string; description?: string; notes: PageData[] }

const kindRank = (kind?: string) => {
  const rank = Object.keys(KINDS).indexOf(kind ?? "")
  return rank === -1 ? Object.keys(KINDS).length : rank
}
const collator = new Intl.Collator("ru", { numeric: true })

/** Порядок в предмете: вид, потом order, потом номер из имени, потом алфавит. */
export function compareNotes(a: PageData, b: PageData): number {
  const x = a.stud!
  const y = b.stud!
  return (
    kindRank(x.kind) - kindRank(y.kind) ||
    (x.order ?? x.number ?? Infinity) - (y.order ?? y.number ?? Infinity) ||
    collator.compare(a.frontmatter?.title ?? "", b.frontmatter?.title ?? "")
  )
}

const isNote = (page: PageData) => page.stud?.subject !== undefined && !page.slug.endsWith("/index")

let cache: { from: unknown; subjects: Subject[] } | undefined

export function subjectsOf(pages: PageData[]): Subject[] {
  if (cache?.from === pages) return cache.subjects
  const byFolder = new Map<string, Subject>()
  for (const page of pages.filter(isNote)) {
    const folder = page.stud!.subject!
    const subject = byFolder.get(folder) ?? {
      folder,
      slug: `${page.slug.split("/")[0]}/index`,
      title: folder,
      notes: [],
    }
    subject.notes.push(page)
    byFolder.set(folder, subject)
  }
  for (const subject of byFolder.values()) {
    subject.notes.sort(compareNotes)
    const index = pages.find((p) => p.slug === subject.slug && p.relativePath && p.stud)
    if (!index) continue
    const { title, description } = index.frontmatter ?? {}
    if (title && title !== "index") subject.title = title
    if (typeof description === "string") subject.description = description
  }
  const subjects = [...byFolder.values()].sort((a, b) => collator.compare(a.title, b.title))
  cache = { from: pages, subjects }
  return subjects
}

export const label = (note: StudData): string => {
  const kind = note.kind && KINDS[note.kind]?.one
  return [kind, kind ? note.number : undefined].filter((x) => x !== undefined).join(" ")
}

export const plural = (n: number, one: string, few: string, many: string) => {
  const tens = n % 100
  const ones = n % 10
  if (tens > 10 && tens < 20) return many
  return ones === 1 ? one : ones > 1 && ones < 5 ? few : many
}

export const relative = (from: string, to: string): string => {
  const up = "../".repeat(from.split("/").length - 1) || "./"
  return up + to.replace(/(^|\/)index$/, "$1")
}
