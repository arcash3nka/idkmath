// Главная и страница предмета: один вид страниц, «index» и «<предмет>/index».
import { KINDS } from "./note-name"
import { label, plural, relative, subjectsOf, type PageData, type Subject } from "./notes"

type Props = { fileData: PageData; allFiles: PageData[]; tree: unknown }

const count = (n: number) => `${n} ${plural(n, "конспект", "конспекта", "конспектов")}`
const shortDate = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long" })

const Progress = ({ subject }: { subject: Subject }) => (
  <span class="progress" data-progress={JSON.stringify(subject.notes.map((n) => n.stud!.key))}>
    <span class="progress-track">
      <span class="progress-fill" />
    </span>
    <span class="progress-text">0 из {subject.notes.length}</span>
  </span>
)

const Home = ({ fileData, allFiles }: Props) => {
  const subjects = subjectsOf(allFiles)
  const recent = subjects
    .flatMap((subject) => subject.notes.map((note) => ({ subject, note })))
    .filter(({ note }) => note.dates?.modified)
    .sort(
      (a, b) =>
        new Date(b.note.dates!.modified!).getTime() - new Date(a.note.dates!.modified!).getTime(),
    )
    .slice(0, 6)
  return (
    <article class="home">
      <h1>Конспекты</h1>
      <section class="continue" hidden>
        <h2>Продолжить</h2>
        <a class="continue-link">
          <span class="continue-title" />
          <span class="continue-place" />
        </a>
      </section>
      <section>
        <h2>Предметы</h2>
        <ul class="subjects">
          {subjects.map((subject) => (
            <li>
              <a href={relative(fileData.slug, subject.slug)}>
                <span class="subject-title">{subject.title}</span>
                <span class="subject-count">{count(subject.notes.length)}</span>
                <Progress subject={subject} />
              </a>
            </li>
          ))}
        </ul>
      </section>
      {recent.length > 0 && (
        <section>
          <h2>Недавно обновлены</h2>
          <ul class="recent">
            {recent.map(({ subject, note }) => (
              <li>
                <a href={relative(fileData.slug, note.slug)}>
                  <span class="recent-title" dangerouslySetInnerHTML={{ __html: note.stud!.titleHtml }} />
                  <span class="recent-meta">
                    {[subject.folder, label(note.stud!), shortDate.format(new Date(note.dates!.modified!))]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section class="transfer">
        <h2>Прогресс</h2>
        <p>Хранится в этом браузере. Чтобы перенести на другое устройство, сохрани файл и загрузи его там.</p>
        <button type="button" data-action="export">
          Сохранить в файл
        </button>
        <button type="button" data-action="import">
          Загрузить из файла
        </button>
        <input type="file" accept="application/json,.json" hidden />
        <p class="transfer-status" role="status" />
      </section>
    </article>
  )
}

const SubjectPage = ({ fileData, allFiles }: Props) => {
  const subject = subjectsOf(allFiles).find((s) => s.slug === fileData.slug)
  if (!subject) return <article class="subject" />
  const groups = new Map<string, PageData[]>()
  for (const note of subject.notes) {
    const name = KINDS[note.stud!.kind ?? ""]?.many ?? ""
    groups.set(name, [...(groups.get(name) ?? []), note])
  }
  return (
    <article class="subject">
      <h1>{subject.title}</h1>
      {subject.description && <p class="subject-about">{subject.description}</p>}
      <Progress subject={subject} />
      {[...groups].map(([name, notes]) => (
        <section>
          {(name || groups.size > 1) && <h2>{name || "Другие заметки"}</h2>}
          <ol class="notes">
            {notes.map((note) => (
              <li data-note={note.stud!.key}>
                <a href={relative(fileData.slug, note.slug)}>
                  <span class="note-number">{note.stud!.number ?? ""}</span>
                  <span class="note-title" dangerouslySetInnerHTML={{ __html: note.stud!.titleHtml }} />
                  <span class="note-done">изучено</span>
                </a>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </article>
  )
}

const isIndex = (slug: string) => slug === "index" || /^[^/]+\/index$/.test(slug)

export function StudPages() {
  return {
    name: "StudPages",
    priority: 100,
    layout: "folder",
    frame: "stud",
    match: ({ slug }: { slug: string }) => isIndex(slug),
    // Страницы для папок без index.md появляются сами
    generate: ({ content }: { content: [unknown, { data: PageData }][] }) => {
      const pages = content.map(([, file]) => file.data)
      const have = new Set(pages.map((page) => page.slug))
      return [{ slug: "index", title: "Конспекты" }, ...subjectsOf([...pages])]
        .filter((page) => !have.has(page.slug))
        .map(({ slug, title }) => ({ slug, title, data: {} }))
    },
    body: () => (props: Props) => (props.fileData.slug === "index" ? <Home {...props} /> : <SubjectPage {...props} />),
  }
}
