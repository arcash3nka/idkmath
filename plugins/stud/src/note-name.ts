// Имя файла → вид заметки, номер и короткое название.
//   «ЛЕК04 Сортировки (АиСД)» → { kind: "ЛЕК", number: 4, title: "Сортировки" }
//   «Мой конспект»            → { title: "Мой конспект" }

export type NoteName = { kind?: string; number?: number; title: string }

/** Виды заметок в том порядке, в котором они стоят на странице предмета. */
export const KINDS: Record<string, { one: string; many: string }> = {
  ЛЕК: { one: "Лекция", many: "Лекции" },
  ПР: { one: "Практика", many: "Практики" },
  К: { one: "Глава", many: "Главы" },
  ЗД: { one: "Задачи", many: "Задачи" },
  ШП: { one: "Шпаргалка", many: "Шпаргалки" },
  ВОП: { one: "Билет", many: "Билеты" },
}

const PREFIXED = new RegExp(`^(${Object.keys(KINDS).join("|")})\\s*(\\d+(?:\\.\\d+)?)?\\s+(.+)$`, "u")

export function parseNoteName(fileName: string, subject?: string): NoteName {
  let name = fileName.normalize("NFC").trim()
  const mark = name.match(/^(.+?)\s*\(([^()]+)\)$/u)
  if (mark && subject && mark[2].toLowerCase() === subject.toLowerCase()) name = mark[1]

  const prefixed = name.match(PREFIXED)
  if (prefixed)
    return {
      kind: prefixed[1],
      number: prefixed[2] ? Number(prefixed[2]) : undefined,
      title: prefixed[3],
    }
  const numbered = name.match(/^(\d+(?:\.\d+)?)[.)]?\s+(.+)$/u)
  if (numbered) return { number: Number(numbered[1]), title: numbered[2] }
  return { title: name, number: name.match(/\d+/) ? Number(name.match(/\d+/)![0]) : undefined }
}
