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
  /** вопрос к экзамену: лежит в подпапке «Экзамен» */
  exam?: boolean
  /** подзаголовок в списке вопросов, свойство «Раздел» */
  section?: string
  /** формулировка вопроса из строки «> **Вопрос 28.** …» */
  question?: string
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

/** questions — вопросы, tasks — задачники «ЗД …»; листаются и считаются вместе: all */
export type Exam = {
  slug: string
  title: string
  date?: string
  questions: PageData[]
  tasks: PageData[]
  all: PageData[]
}
export type Subject = {
  folder: string
  slug: string
  title: string
  description?: string
  /** чьи лекции и практики: свойства «Лектор» и «Практик» в index.md предмета */
  lecturer?: string
  tutor?: string
  notes: PageData[]
  exam?: Exam
}

/** Подпапка предмета, из которой получается раздел «Вопросы к экзамену» */
export const EXAM_FOLDER = "Экзамен"
export const EXAM_TITLE = "Вопросы к экзамену"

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

const nameOf = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined)

/** «Чухнов Антон Сергеевич» → «Чухнов А. С.» */
export const shortName = (name: string) => {
  const [last, ...rest] = name.split(/\s+/)
  return [last, ...rest.map((part) => `${part[0]}.`)].join("\u00a0")
}

/** Подписи «Лекции: …», «Практики: …»; один человек — одной строкой */
export function teachersOf(subject: Subject): { role: string; name: string }[] {
  const { lecturer, tutor } = subject
  if (lecturer && lecturer === tutor) return [{ role: "Лекции и практики", name: lecturer }]
  return [
    ...(lecturer ? [{ role: "Лекции", name: lecturer }] : []),
    ...(tutor ? [{ role: "Практики", name: tutor }] : []),
  ]
}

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
    byFolder.set(folder, subject)
    if (page.stud!.exam) {
      const slug = `${page.slug.split("/").slice(0, 2).join("/")}/index`
      subject.exam ??= { slug, title: EXAM_TITLE, questions: [], tasks: [], all: [] }
      subject.exam[page.stud!.kind === "ЗД" ? "tasks" : "questions"].push(page)
    } else subject.notes.push(page)
  }
  for (const subject of byFolder.values()) {
    subject.notes.sort(compareNotes)
    if (subject.exam) {
      const exam = subject.exam
      exam.questions.sort(compareNotes)
      exam.tasks.sort(compareNotes)
      exam.all = [...exam.questions, ...exam.tasks]
      const own = pages.find((p) => p.slug === exam.slug && p.relativePath && p.stud)
      if (own?.frontmatter?.title) exam.title = own.frontmatter.title
      exam.date = own?.stud?.date
    }
    const index = pages.find((p) => p.slug === subject.slug && p.relativePath && p.stud)
    if (!index) continue
    const { title, description } = index.frontmatter ?? {}
    if (title && title !== "index") subject.title = title
    if (typeof description === "string") subject.description = description
    subject.lecturer = nameOf(index.frontmatter?.["Лектор"])
    subject.tutor = nameOf(index.frontmatter?.["Практик"])
  }
  const subjects = [...byFolder.values()].sort((a, b) => collator.compare(a.title, b.title))
  cache = { from: pages, subjects }
  return subjects
}

export const label = (note: StudData): string => {
  if (note.exam && note.kind === "ЗД") return "Задачи"
  if (note.exam) return note.number === undefined ? "Вопрос" : `Вопрос ${note.number}`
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
