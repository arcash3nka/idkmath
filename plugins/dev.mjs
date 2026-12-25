// Локальный просмотр: собирает сайт, отдаёт его по адресу как на GitHub Pages и
// пересобирает после правок в stud/, plugins/ и настройках. Штатный `quartz build --serve`
// не подходит: он следит за всем node_modules и упирается в предел открытых файлов macOS.
import { spawn } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"
import serveHandler from "serve-handler"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const port = Number(process.env.PORT) || 8080
const config = fs.readFileSync(path.join(root, "quartz.config.yaml"), "utf8")
const base = "/" + (config.match(/^\s*baseUrl:\s*[^/\s]+\/(\S+)/m)?.[1] ?? "")

const run = (...args) =>
  new Promise((done) =>
    spawn(process.execPath, args, { cwd: root, stdio: "inherit" }).on("exit", (code) => done(code === 0)),
  )

// Две папки по очереди: пока идёт сборка или в ней ошибка, открыта прошлая удачная версия
const folders = ["a", "b"].map((x) => path.join(root, ".quartz-cache", `site-${x}`))
let live

async function build(withPlugins) {
  if (withPlugins)
    for (const name of ["viz", "stud"]) if (!(await run(`plugins/${name}/build.mjs`))) return
  if (!live && !(await run("quartz/bootstrap-cli.mjs", "plugin", "install"))) return
  const next = folders.find((folder) => folder !== live)
  if (await run("quartz/bootstrap-cli.mjs", "build", "-d", "stud", "-o", next)) {
    live = next
    console.log(`\nГотово: http://localhost:${port}${base}/ (обнови страницу)`)
  } else console.error("\nНовая версия не собралась, открыта прошлая. Исправь ошибку и сохрани файл.")
}

let busy = false
let waiting = null
let timer
function schedule(withPlugins) {
  waiting = { plugins: withPlugins || !!waiting?.plugins }
  clearTimeout(timer)
  timer = setTimeout(async () => {
    if (busy) return
    busy = true
    while (waiting) {
      const { plugins } = waiting
      waiting = null
      await build(plugins)
    }
    busy = false
  }, 300)
}

const skip = (file) => /(^|\/)(dist|node_modules)(\/|$)|\.DS_Store$/.test(file ?? "")
fs.watch(path.join(root, "stud"), { recursive: true }, (_, file) => skip(file) || schedule(false))
fs.watch(path.join(root, "plugins"), { recursive: true }, (_, file) => skip(file) || schedule(true))
fs.watch(path.join(root, "quartz.config.yaml"), () => schedule(false))

http
  .createServer((req, res) => {
    if (!live) return res.writeHead(503, { "content-type": "text/plain; charset=utf-8" }).end("Сайт собирается, обнови страницу.")
    if (base !== "/" && !req.url.startsWith(`${base}/`)) return res.writeHead(302, { location: `${base}/` }).end()
    if (base !== "/") req.url = req.url.slice(base.length)
    return serveHandler(req, res, { public: live, cleanUrls: true, directoryListing: false })
  })
  .listen(port)

schedule(true)
