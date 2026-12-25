// Каркас страницы: узкая полоса сверху, текст, справа оглавление.
import { label, relative, subjectsOf, type PageData, type TocItem } from "../notes"

type Component = (props: any) => any
type FrameProps = {
  componentData: { fileData: PageData; allFiles: PageData[]; cfg: { pageTitle: string } } & Record<string, unknown>
  header: Component[]
  pageBody: Component
}

const longDate = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", year: "numeric" })
const formatDate = (value?: string) => {
  const date = value ? new Date(value) : undefined
  return date && !Number.isNaN(date.getTime()) ? longDate.format(date).replace(/\s*г\.$/, "") : undefined
}
const Html = ({ html, ...rest }: { html: string; [key: string]: unknown }) => (
  <span {...rest} dangerouslySetInnerHTML={{ __html: html }} />
)

const Toc = ({ items }: { items: TocItem[] }) => (
  <ol>
    {items.map((item) => (
      <li>
        <a href={`#${item.id}`} data-no-prefetch>
          <Html html={item.html} />
        </a>
        {item.children.length > 0 && (
          <ol>
            {item.children.map((child) => (
              <li>
                <a href={`#${child.id}`} data-no-prefetch>
                  <Html html={child.html} />
                </a>
              </li>
            ))}
          </ol>
        )}
      </li>
    ))}
  </ol>
)

function Note({ data, Content }: { data: FrameProps["componentData"]; Content: Component }) {
  const { fileData: page, allFiles } = data
  const note = page.stud!
  const subject = subjectsOf(allFiles).find((s) => s.folder === note.subject)
  // Вопросы к экзамену листаются между собой, конспекты — между собой
  const exam = note.exam ? subject?.exam : undefined
  const row = exam?.all ?? subject?.notes ?? []
  const at = row.findIndex((n) => n.slug === page.slug)
  const previous = at > 0 ? row[at - 1] : undefined
  const next = at >= 0 ? row[at + 1] : undefined
  const parent = exam ?? subject
  const part = exam && (note.kind === "ЗД" ? exam.tasks : exam.questions)
  const place = part && `${label(note)}${note.kind === "ЗД" ? ` ${part.indexOf(page) + 1}` : ""} из ${part.length}`
  const self = page.slug.replace(/\/index$/, "")
  const backlinks = allFiles.filter((p) => p.slug !== page.slug && p.stud && p.links?.includes(self))
  const chapter = note.chapter?.replace(/^\d+\.\s*/, "")
  const meta = (
    exam
      ? [place, note.section ?? chapter]
      : [label(note), chapter, formatDate(note.date)]
  ).filter(Boolean)
  const teacher =
    note.kind === "ЛЕК" && subject?.lecturer
      ? `Лектор: ${subject.lecturer}`
      : note.kind === "ПР" && subject?.tutor
        ? `Преподаватель практики: ${subject.tutor}`
        : undefined
  const classes = [page.frontmatter?.cssclasses ?? []].flat().join(" ")

  return (
    <div class="sheet">
      <main
        class={`note ${classes}`}
        data-note={note.key}
        data-subject={subject?.title}
        data-exam={exam ? "" : undefined}
      >
        <header class="note-head">
          {subject && parent && (
            <a class="note-subject" href={relative(page.slug, parent.slug)}>
              {exam ? `${subject.title}: ${exam.title.toLowerCase()}` : subject.title}
            </a>
          )}
          <h1 dangerouslySetInnerHTML={{ __html: note.titleHtml }} />
          {meta.length > 0 && <p class="note-meta">{meta.join(" · ")}</p>}
          {teacher && <p class="note-meta note-teacher">{teacher}</p>}
        </header>
        {note.toc.length > 1 && (
          <details class="toc-inline">
            <summary>Содержание</summary>
            <Toc items={note.toc} />
          </details>
        )}
        <Content {...data} />
        <footer class="note-foot">
          <button type="button" class="mark" aria-pressed="false">
            {exam ? "Отметить: знаю" : "Отметить изученным"}
          </button>
          {(previous || next) && (
            <nav class="around" aria-label="Соседние конспекты">
              {previous ? (
                <a rel="prev" href={relative(page.slug, previous.slug)}>
                  <small>Назад{label(previous.stud!) && `, ${label(previous.stud!).toLowerCase()}`}</small>
                  <Html html={previous.stud!.titleHtml} />
                </a>
              ) : (
                <span />
              )}
              {next && (
                <a rel="next" href={relative(page.slug, next.slug)}>
                  <small>Дальше{label(next.stud!) && `, ${label(next.stud!).toLowerCase()}`}</small>
                  <Html html={next.stud!.titleHtml} />
                </a>
              )}
            </nav>
          )}
          {backlinks.length > 0 && (
            <section class="backlinks">
              <h2>Сюда ссылаются</h2>
              <ul>
                {backlinks.map((p) => (
                  <li>
                    <a href={relative(page.slug, p.slug)}>
                      <Html html={p.stud!.titleHtml} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </footer>
      </main>
      {note.toc.length > 1 && (
        <aside class="toc" aria-label="Содержание">
          <Toc items={note.toc} />
        </aside>
      )}
    </div>
  )
}

export const StudFrame = {
  name: "stud",
  slots: ["header"],
  render({ componentData, header, pageBody: Content }: FrameProps) {
    const { fileData } = componentData
    const home = relative(fileData.slug === "404" ? "index" : fileData.slug, "index")
    const isNote = fileData.stud && !/(^|\/)index$/.test(fileData.slug)
    return (
      <>
        <header class="bar">
          <a class="site-name" href={home}>
            <img src={`${home}static/icon.png`} alt="" width="32" height="32" />
            {componentData.cfg.pageTitle}
          </a>
          <div class="bar-tools">
            {header.map((Item) => (
              <Item {...componentData} />
            ))}
          </div>
        </header>
        {isNote ? (
          <Note data={componentData} Content={Content} />
        ) : (
          <main class="sheet page-list">
            <Content {...componentData} />
          </main>
        )}
      </>
    )
  },
}
