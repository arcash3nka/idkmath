import {
  CHANGED,
  mergeProgress,
  parseProgress,
  readProgress,
  updateProgress,
} from "../../../shared/progress"

const $ = <T extends HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)
const $$ = <T extends HTMLElement>(selector: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(selector),
]
const sitePath = () => `${document.body.dataset.basepath ?? ""}/`

/** Видимый текст: у формул есть скрытая копия для чтения с экрана. */
function textOf(element?: Element | null): string {
  const copy = element?.cloneNode(true) as Element | undefined
  copy?.querySelectorAll(".katex-mathml").forEach((x) => x.remove())
  return copy?.textContent?.replace(/\s+/g, " ").trim() ?? ""
}

function paint() {
  const { done, last } = readProgress()
  for (const bar of $$("[data-progress]")) {
    const keys: string[] = JSON.parse(bar.dataset.progress!)
    const ready = keys.filter((key) => done[key]).length
    $(".progress-fill", bar)!.style.width = `${keys.length ? (ready / keys.length) * 100 : 0}%`
    $(".progress-text", bar)!.textContent = `${ready} из ${keys.length}`
  }
  for (const row of $$("li[data-note]")) row.classList.toggle("is-done", !!done[row.dataset.note!])

  const mark = $(".mark")
  if (mark) {
    const note = $(".note")!
    const ready = !!done[note.dataset.note!]
    const [on, off] = "exam" in note.dataset ? ["Знаю", "Отметить: знаю"] : ["Изучено", "Отметить изученным"]
    mark.setAttribute("aria-pressed", String(ready))
    mark.textContent = ready ? on : off
  }
  // «Начать» ведёт к первому вопросу, который ещё не отмечен
  const start = $<HTMLAnchorElement>(".exam-start")
  if (start) {
    const rows = $$(".exam li[data-note]")
    const at = rows.findIndex((row) => !done[row.dataset.note!])
    start.href = $<HTMLAnchorElement>("a", rows[Math.max(at, 0)])!.href
    start.textContent =
      at === -1
        ? "Все вопросы отмечены, пройти заново"
        : at === 0
          ? "Начать с первого вопроса"
          : $(".note-number", rows[at])!.textContent
            ? `Продолжить с вопроса ${$(".note-number", rows[at])!.textContent}`
            : `Продолжить: ${textOf($(".note-title > span", rows[at]))}`
  }
  const section = $(".continue")
  if (section && last) {
    section.hidden = false
    $<HTMLAnchorElement>(".continue-link", section)!.href = sitePath() + last.url
    $(".continue-title", section)!.textContent = last.title
    $(".continue-place", section)!.textContent = [last.subject, last.place].filter(Boolean).join(", ")
  }
}

/** Оглавление подсвечивает место, где читают; оно же запоминается для «Продолжить». */
function followReading(note: HTMLElement) {
  const links = new Map(
    $$<HTMLAnchorElement>(".toc a").map((a) => [decodeURIComponent(a.hash.slice(1)), a]),
  )
  const headings = $$("article :is(h1,h2,h3,h4,h5,h6)[id]", note)
  const toc = $(".toc")
  let current: string | undefined | null = null

  const update = () => {
    let place: HTMLElement | undefined
    for (const heading of headings) {
      if (!heading.offsetParent) continue
      if (heading.getBoundingClientRect().top > 120) break
      place = heading
    }
    if (place?.id === current) return
    current = place?.id
    for (const a of links.values()) a.removeAttribute("aria-current")
    $$(".toc > ol > li").forEach((li) => li.classList.remove("is-open"))
    const link = current ? links.get(current) : undefined
    if (link) {
      link.setAttribute("aria-current", "true")
      link.closest(".toc > ol > li")?.classList.add("is-open")
      if (toc && toc.scrollHeight > toc.clientHeight) {
        const top = link.getBoundingClientRect().top - toc.getBoundingClientRect().top
        if (top < 40 || top > toc.clientHeight - 60) toc.scrollTop += top - toc.clientHeight / 3
      }
    }
    remember(note, link)
  }
  let frame = 0
  const onScroll = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }
  update()
  addEventListener("scroll", onScroll, { passive: true })
  window.addCleanup(() => removeEventListener("scroll", onScroll))
}

function remember(note: HTMLElement, link?: HTMLAnchorElement) {
  const hash = link?.hash ?? ""
  const section = link?.closest(".toc > ol > li")?.querySelector("a")
  updateProgress((progress) => {
    progress.last = {
      url: location.pathname.slice(sitePath().length) + hash,
      title: textOf($("h1", note)),
      subject: note.dataset.subject ?? "",
      place: textOf(section) || undefined,
    }
  }, true)
}

function setupTransfer(section: HTMLElement) {
  const file = $<HTMLInputElement>("input", section)!
  const say = (text: string) => ($(".transfer-status", section)!.textContent = text)
  const save = () => {
    const blob = new Blob([JSON.stringify(readProgress(), null, 2)], { type: "application/json" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `progress-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    say("Файл сохранён.")
  }
  const load = async () => {
    const chosen = file.files?.[0]
    file.value = ""
    if (!chosen) return
    try {
      const incoming = parseProgress(await chosen.text())
      updateProgress((progress) => Object.assign(progress, mergeProgress(progress, incoming)))
      const notes = Object.keys(incoming.done).length
      const steps = Object.keys(incoming.steps).length
      say(`Загружено и объединено с тем, что было здесь. Изученных конспектов в файле: ${notes}, шагов: ${steps}.`)
    } catch (err) {
      say((err as Error).message)
    }
  }
  const onClick = (e: Event) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>("[data-action]")?.dataset.action
    if (action === "export") save()
    if (action === "import") file.click()
  }
  section.addEventListener("click", onClick)
  file.addEventListener("change", load)
  window.addCleanup(() => {
    section.removeEventListener("click", onClick)
    file.removeEventListener("change", load)
  })
}

/** Строчная формула шире экрана прокручивается внутри себя, как и выключная. */
function fitInlineMath(note: HTMLElement) {
  const formulas = $$("article .katex", note).filter((x) => !x.closest(".math-block"))
  let width = 0
  const fit = () => {
    if (note.clientWidth === width) return
    width = note.clientWidth
    formulas.forEach((x) => x.classList.remove("is-wide"))
    const wide = formulas.filter((x) =>
      [...x.querySelectorAll<HTMLElement>(".katex-html > *")].some((part) => part.offsetWidth > width - 40),
    )
    wide.forEach((x) => x.classList.add("is-wide"))
  }
  const observer = new ResizeObserver(fit)
  observer.observe(note)
  void document.fonts?.ready.then(() => {
    width = 0
    fit()
  })
  window.addCleanup(() => observer.disconnect())
}

function setup() {
  paint()
  const note = $(".note")
  if (note) {
    followReading(note)
    fitInlineMath(note)
    const mark = $(".mark", note)
    const toggle = () =>
      updateProgress(({ done }) => {
        const key = note.dataset.note!
        if (done[key]) delete done[key]
        else done[key] = Date.now()
      })
    mark?.addEventListener("click", toggle)
    window.addCleanup(() => mark?.removeEventListener("click", toggle))

    const drawer = $<HTMLDetailsElement>(".toc-inline", note)
    const close = (e: Event) => (e.target as HTMLElement).closest("a") && (drawer!.open = false)
    drawer?.addEventListener("click", close)
    window.addCleanup(() => drawer?.removeEventListener("click", close))
  }
  const transfer = $(".transfer")
  if (transfer) setupTransfer(transfer)
}

document.addEventListener("nav", setup)
document.addEventListener(CHANGED, paint)
// прогресс изменился в соседней вкладке
addEventListener("storage", paint)
