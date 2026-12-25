// Прогресс читателя: localStorage, один ключ на весь сайт.
//   done  — «изучено» по пути заметки
//   steps — шаги уроков по «путь заметки#название шага»
//   last  — где остановился
export type StepRecord = { status: "seen" | "wrong" | "done"; answer?: unknown; at: number }
export type Last = { url: string; title: string; subject: string; place?: string }
export type Progress = {
  version: 1
  done: Record<string, number>
  steps: Record<string, StepRecord>
  last?: Last
}

const KEY = "stud:progress"
export const CHANGED = "stud:progress"
const empty = (): Progress => ({ version: 1, done: {}, steps: {} })
const isObject = (x: unknown): x is Record<string, any> => !!x && typeof x === "object" && !Array.isArray(x)

/** Чужой или испорченный файл → понятная ошибка, а не сломанный прогресс. */
export function parseProgress(text: string): Progress {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error("Это не файл прогресса: внутри не JSON.")
  }
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.done) || !isObject(raw.steps))
    throw new Error("Это не файл прогресса с этого сайта.")
  const progress = empty()
  for (const [key, at] of Object.entries(raw.done)) if (typeof at === "number") progress.done[key] = at
  for (const [key, step] of Object.entries(raw.steps))
    if (isObject(step) && ["seen", "wrong", "done"].includes(step.status) && typeof step.at === "number")
      progress.steps[key] = { status: step.status, answer: step.answer, at: step.at }
  if (isObject(raw.last) && [raw.last.url, raw.last.title, raw.last.subject].every((x) => typeof x === "string"))
    progress.last = {
      url: raw.last.url.replace(/^[/\\]+/, ""), // только страницы этого сайта
      title: raw.last.title,
      subject: raw.last.subject,
      place: typeof raw.last.place === "string" ? raw.last.place : undefined,
    }
  return progress
}

/** Объединение: ничего не теряется, при споре побеждает более свежая запись. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const steps = { ...a.steps }
  for (const [key, step] of Object.entries(b.steps)) if (!steps[key] || steps[key].at <= step.at) steps[key] = step
  return { version: 1, done: { ...b.done, ...a.done }, steps, last: a.last ?? b.last }
}

export function readProgress(): Progress {
  try {
    const saved = localStorage.getItem(KEY)
    return saved ? parseProgress(saved) : empty()
  } catch {
    return empty()
  }
}

export function updateProgress(change: (progress: Progress) => void, quiet = false): void {
  const progress = readProgress()
  change(progress)
  try {
    localStorage.setItem(KEY, JSON.stringify(progress))
  } catch {
    // хранилище закрыто или переполнено: страница работает, прогресс не запомнится
  }
  if (!quiet) document.dispatchEvent(new CustomEvent(CHANGED))
}
