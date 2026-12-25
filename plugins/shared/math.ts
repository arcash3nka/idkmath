import katex from "katex"

/** Формула → HTML. Ошибка в формуле не роняет сборку: возвращается текст и причина. */
export function renderMath(tex: string, display: boolean): { html: string; error?: string } {
  const options = { displayMode: display, output: "htmlAndMathml", strict: false, trust: false } as const
  try {
    return { html: katex.renderToString(tex, { ...options, throwOnError: true }) }
  } catch (err) {
    const reason = (err as Error).message.replace(/^KaTeX parse error:\s*/, "")
    return { html: katex.renderToString(tex, { ...options, throwOnError: false }), error: reason }
  }
}
