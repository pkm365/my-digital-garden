import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative, FullSlug } from "../../util/path"
import { END_YEAR, START_YEAR, bareTitle, dailyLogs, daysInMonth, isoDate } from "./journal"

const WEEKDAYS_SHORT = ["一", "二", "三", "四", "五", "六", "日"]

const mondayFirstOffset = (year: number, month: number) =>
  (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7

const miniCalScript = `
function initMiniCal() {
  const roots = document.querySelectorAll(".being-minical")
  for (const root of roots) {
    if (root.dataset.ready === "1") continue
    root.dataset.ready = "1"
    const now = new Date()
    const todayIso =
      now.getFullYear() +
      "-" +
      String(now.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(now.getDate()).padStart(2, "0")
    const entries = JSON.parse(root.dataset.entries || "{}")
    const startYear = Number(root.dataset.startYear || "2027")
    const endYear = Number(root.dataset.endYear || "2031")
    let curYear = Number(root.dataset.initYear || String(startYear))
    let curMonth = Number(root.dataset.initMonth || "1")

    const label = root.querySelector(".being-minical-label")
    const grid = root.querySelector(".being-minical-grid")
    const prevBtn = root.querySelector('[data-dir="prev"]')
    const nextBtn = root.querySelector('[data-dir="next"]')

    function render() {
      if (!grid || !label) return
      label.textContent = curYear + "年" + curMonth + "月"
      const offset = (new Date(Date.UTC(curYear, curMonth - 1, 1)).getUTCDay() + 6) % 7
      const total = new Date(Date.UTC(curYear, curMonth, 0)).getUTCDate()
      let html = ""
      for (let i = 0; i < offset; i++) {
        html += '<span class="being-minical-cell is-pad"></span>'
      }
      for (let d = 1; d <= total; d++) {
        const iso =
          curYear + "-" + String(curMonth).padStart(2, "0") + "-" + String(d).padStart(2, "0")
        const hit = entries[iso]
        const isToday = iso === todayIso
        const cls =
          "being-minical-cell" +
          (hit ? " is-filled" : "") +
          (isToday ? " is-today" : "")
        if (hit) {
          const title = (hit.title || iso).replace(/"/g, "&quot;")
          html += '<a class="' + cls + '" href="' + hit.href + '" title="' + iso + " · " + title + '">' + d + "</a>"
        } else {
          html += '<span class="' + cls + '">' + d + "</span>"
        }
      }
      grid.innerHTML = html
    }

    prevBtn?.addEventListener("click", () => {
      if (curYear === startYear && curMonth === 1) return
      curMonth -= 1
      if (curMonth < 1) {
        curMonth = 12
        curYear -= 1
      }
      render()
    })
    nextBtn?.addEventListener("click", () => {
      if (curYear === endYear && curMonth === 12) return
      curMonth += 1
      if (curMonth > 12) {
        curMonth = 1
        curYear += 1
      }
      render()
    })
    render()
  }
}
document.addEventListener("nav", initMiniCal)
initMiniCal()
`

const MiniCalendar = (() => {
  const Component: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
    // Home already has the full interactive calendar; keep the mini calendar for inner pages.
    if (fileData.slug === "index") return null

    const logs = dailyLogs(allFiles)
    const entries: Record<string, { href: string; title: string }> = {}
    for (const { file, date } of logs) {
      if (!file.slug) continue
      entries[date] = {
        href: resolveRelative(fileData.slug!, file.slug as FullSlug),
        title: bareTitle(file.frontmatter?.title ?? date),
      }
    }

    // Default to latest log month (or 2027-01)
    const latest = logs[0]?.date ?? `${START_YEAR}-01-01`
    const initYear = Number(latest.slice(0, 4)) || START_YEAR
    const initMonth = Number(latest.slice(5, 7)) || 1
    const offset = mondayFirstOffset(initYear, initMonth)
    const total = daysInMonth(initYear, initMonth)

    return (
      <section
        class={`being-minical ${displayClass ?? ""}`.trim()}
        data-entries={JSON.stringify(entries)}
        data-start-year={String(START_YEAR)}
        data-end-year={String(END_YEAR)}
        data-init-year={String(initYear)}
        data-init-month={String(initMonth)}
        aria-label="月历导航"
      >
        <div class="being-minical-head">
          <span class="being-minical-label">
            {initYear}年{initMonth}月
          </span>
          <div class="being-minical-nav">
            <button type="button" data-dir="prev" aria-label="上个月">
              ‹
            </button>
            <button type="button" data-dir="next" aria-label="下个月">
              ›
            </button>
          </div>
        </div>
        <div class="being-minical-wk">
          {WEEKDAYS_SHORT.map((w) => (
            <span>{w}</span>
          ))}
        </div>
        <div class="being-minical-grid">
          {Array.from({ length: offset }).map(() => (
            <span class="being-minical-cell is-pad" />
          ))}
          {Array.from({ length: total }, (_, i) => {
            const d = i + 1
            const iso = isoDate(initYear, initMonth, d)
            const hit = entries[iso]
            return hit ? (
              <a
                class="being-minical-cell is-filled"
                href={hit.href}
                title={`${iso} · ${hit.title}`}
              >
                {d}
              </a>
            ) : (
              <span class="being-minical-cell">{d}</span>
            )
          })}
        </div>
      </section>
    )
  }

  Component.afterDOMLoaded = miniCalScript
  return Component
}) satisfies QuartzComponentConstructor

export default MiniCalendar
