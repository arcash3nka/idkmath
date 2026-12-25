// Плеер без привязки к сайту: renderPlayer(element, data) → функция очистки.
//   data      — разобранная спека блока viz: { sort: "merge", data: [...] }
//   data.html — для frames: готовый HTML шагов (формулы посчитаны при сборке)
import { AV } from "./engine-globals.js"
import core from "./engine/core.js"
import { kinds } from "virtual:kinds"

const moduleOf = (m) => m.default ?? m

// kind.needs: ["vendor/three.cjs", "kinds/plot.js"] — зависимости вида
const loaders = { "vendor/three.cjs": () => import("./engine/vendor/three.cjs") }
AV.load = async (rel) => {
  const kind = rel.match(/^kinds\/(.+)\.js$/)?.[1]
  const load = kind ? kinds[kind] : loaders[rel]
  if (!load) throw new Error(`плеер не знает зависимость ${rel}`)
  return moduleOf(await load())
}

// Вид frames рисует markdown средствами Obsidian; здесь ему отдаётся готовый HTML.
const rendererFor = (html) => ({
  MarkdownRenderer: {
    render: async (_app, source, el) => {
      el.innerHTML = html[source] ?? ""
    },
  },
})

export async function renderPlayer(element, data) {
  const { html, ...spec } = data
  const name = Object.keys(spec)[0]
  if (!kinds[name]) throw new Error(`неизвестный вид «${name}»`)
  const kind = moduleOf(await kinds[name]())
  const env = html ? { ...AV, app: {}, obsidian: rendererFor(html) } : AV
  return core.mount(element, spec, kind, env)
}
