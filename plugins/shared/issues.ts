// Замечания сборки. Плагины складывают их в file.data.studIssues,
// плагин stud в конце печатает все разом: файл, строка, что не так.
export type Issue = {
  /** error останавливает сборку, warn — только предупреждает */
  level: "error" | "warn"
  line?: number
  message: string
}

type WithData = { data: Record<string, unknown> }

export function addIssue(file: WithData, issue: Issue): void {
  const list = (file.data.studIssues ??= []) as Issue[]
  list.push(issue)
}

export const issuesOf = (data: Record<string, unknown>): Issue[] =>
  (data.studIssues as Issue[] | undefined) ?? []
