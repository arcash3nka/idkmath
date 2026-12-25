// Главная и страница предмета: один вид страниц, «index» и «<предмет>/index».
import { toHtml } from "hast-util-to-html"
import { KINDS } from "./note-name"
import { EXAM_FOLDER, label, plural, relative, shortName, subjectsOf, teachersOf, type Exam, type PageData, type Subject } from "./notes"

type Props = { fileData: PageData; allFiles: PageData[]; tree: unknown; cfg: { pageTitle: string } }

const count = (n: number) => `${n} ${plural(n, "конспект", "конспекта", "конспектов")}`
const shortDate = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long" })

const questions = (n: number) => `${n} ${plural(n, "вопрос", "вопроса", "вопросов")}`
const taskSets = (n: number) => `${n} ${plural(n, "тип задач", "типа задач", "типов задач")}`
const examMeta = (exam: Exam) =>
  [
    exam.questions.length > 0 && questions(exam.questions.length),
    exam.tasks.length > 0 && taskSets(exam.tasks.length),
    dayOf(exam.date) && `экзамен ${dayOf(exam.date)}`,
  ]
    .filter(Boolean)
    .join(", ")
const dayOf = (value?: string) => {
  const date = value ? new Date(value) : undefined
  return date && !Number.isNaN(date.getTime()) ? shortDate.format(date) : undefined
}

const Progress = ({ notes }: { notes: PageData[] }) => (
  <span class="progress" data-progress={JSON.stringify(notes.map((n) => n.stud!.key))}>
    <span class="progress-track">
      <span class="progress-fill" />
    </span>
    <span class="progress-text">0 из {notes.length}</span>
  </span>
)

/** Вход в вопросы: на главной и на странице предмета */
const ExamLink = ({ from, exam, title }: { from: string; exam: Exam; title: string }) => (
  <a class="exam-link" href={relative(from, exam.slug)}>
    <span class="exam-title">{title}</span>
    <span class="exam-meta">{examMeta(exam)}</span>
    <Progress notes={exam.all} />
  </a>
)

const Home = ({ fileData, allFiles, cfg }: Props) => {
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
      <header class="home-head">
        <img src="./static/icon.png" alt="" width="88" height="88" />
        <div>
          <h1>{cfg.pageTitle}</h1>
          <p>Конспекты лекций и практик, вопросы к экзаменам</p>
        </div>
      </header>
      <section class="continue" hidden>
        <h2>Продолжить</h2>
        <a class="continue-link">
          <span class="continue-title" />
          <span class="continue-place" />
        </a>
      </section>
      {subjects.some((subject) => subject.exam) && (
        <section>
          <h2>Подготовка к экзамену</h2>
          <div class="exams">
            {subjects.map(
              (subject) =>
                subject.exam && <ExamLink from={fileData.slug} exam={subject.exam} title={subject.title} />,
            )}
          </div>
        </section>
      )}
      <section>
        <h2>Предметы</h2>
        <ul class="subjects">
          {subjects.map((subject) => (
            <li>
              <a href={relative(fileData.slug, subject.slug)}>
                <span class="subject-title">{subject.title}</span>
                <span class="subject-count">{count(subject.notes.length)}</span>
                {teachersOf(subject).length > 0 && (
                  <span class="subject-teachers">
                    {teachersOf(subject)
                      .map(({ role, name }, i) => `${i ? role.toLowerCase() : role}: ${shortName(name)}`)
                      .join(", ")}
                  </span>
                )}
                <Progress notes={subject.notes} />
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
      {teachersOf(subject).length > 0 && (
        <dl class="teachers">
          {teachersOf(subject).map(({ role, name }) => (
            <div>
              <dt>{role}</dt>
              <dd>{name}</dd>
            </div>
          ))}
        </dl>
      )}
      <Progress notes={subject.notes} />
      {subject.exam && <ExamLink from={fileData.slug} exam={subject.exam} title={subject.exam.title} />}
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

const ExamPage = ({ fileData, allFiles, tree }: Props) => {
  const subject = subjectsOf(allFiles).find((s) => s.exam?.slug === fileData.slug)
  if (!subject?.exam) return <article class="exam" />
  const { exam } = subject
  const sections = new Map<string, PageData[]>()
  for (const note of exam.questions) {
    const name = note.stud!.section ?? ""
    sections.set(name, [...(sections.get(name) ?? []), note])
  }
  if (exam.tasks.length) sections.set("Практические задачи", exam.tasks)
  const about = fileData.stud ? toHtml(tree as never).trim() : ""
  return (
    <article class="exam">
      <a class="note-subject" href={relative(fileData.slug, subject.slug)}>
        {subject.title}
      </a>
      <h1>{exam.title}</h1>
      <p class="exam-meta">{examMeta(exam)}</p>
      <Progress notes={exam.all} />
      <a class="exam-start" href={relative(fileData.slug, exam.all[0].slug)}>
        Начать с первого вопроса
      </a>
      {about && <div class="exam-about" dangerouslySetInnerHTML={{ __html: about }} />}
      {[...sections].map(([name, notes]) => (
        <section>
          {name && <h2>{name}</h2>}
          <ol class="notes">
            {notes.map((note) => (
              <li data-note={note.stud!.key}>
                <a href={relative(fileData.slug, note.slug)}>
                  <span class="note-number">{note.stud!.number ?? ""}</span>
                  <span class="note-title">
                    <span dangerouslySetInnerHTML={{ __html: note.stud!.titleHtml }} />
                    {note.stud!.question && <small>{note.stud!.question}</small>}
                  </span>
                  <span class="note-done">знаю</span>
                </a>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </article>
  )
}

const examSlug = `/${EXAM_FOLDER.toLowerCase()}/index`
const isExam = (slug: string) => slug.split("/").length === 3 && slug.endsWith(examSlug)
const isIndex = (slug: string) => slug === "index" || /^[^/]+\/index$/.test(slug) || isExam(slug)

export function StudPages() {
  return {
    name: "StudPages",
    priority: 100,
    layout: "folder",
    frame: "stud",
    match: ({ slug }: { slug: string }) => isIndex(slug),
    // Страницы для папок без index.md появляются сами
    generate: ({ content, cfg }: { content: [unknown, { data: PageData }][]; cfg: { pageTitle: string } }) => {
      const pages = content.map(([, file]) => file.data)
      const have = new Set(pages.map((page) => page.slug))
      const subjects = subjectsOf([...pages])
      return [{ slug: "index", title: cfg.pageTitle }, ...subjects, ...subjects.flatMap((s) => s.exam ?? [])]
        .filter((page) => !have.has(page.slug))
        .map(({ slug, title }) => ({ slug, title, data: {} }))
    },
    body: () => (props: Props) => {
      const Page = props.fileData.slug === "index" ? Home : isExam(props.fileData.slug) ? ExamPage : SubjectPage
      return <Page {...props} />
    },
  }
}
