import { FullSlug, resolveRelative } from "../../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import {
  END_YEAR,
  START_YEAR,
  TOTAL_DAYS,
  bareTitle,
  dailyLogs,
  dayNumber,
  daysInMonth,
  isoDate,
  longDate,
} from "./journal"

const RECENT = 5
const YEARS = Array.from({ length: END_YEAR - START_YEAR + 1 }, (_, i) => START_YEAR + i)
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const WEEKDAY_HEADERS = ["一", "二", "三", "四", "五", "六", "日"]

/** Home page opening: focused monthly calendar (default) + toggleable five-year grid, and latest logs. */
const JournalHome: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  if (fileData.slug !== "index") return null

  const logs = dailyLogs(allFiles)
  const byDate = new Map(logs.map((log) => [log.date, log]))
  const written = [...byDate.keys()].filter((d) => {
    const n = dayNumber(d)
    return n >= 1 && n <= TOTAL_DAYS
  }).length
  const link = (slug: string) => resolveRelative(fileData.slug!, slug as FullSlug)

  return (
    <div class="journal-home">
      <section class="journal-years" data-view="month" aria-label="五年实验进度">
        <div class="journal-head-row">
          <p class="journal-count">
            <span class="journal-day">五年实验</span>
            <span>
              {START_YEAR} — {END_YEAR}
            </span>
            <span>共 {TOTAL_DAYS} 天</span>
            <span>已写下 {written} 天</span>
          </p>
          <div class="journal-view-toggle" role="tablist" aria-label="日历视图切换">
            <button
              type="button"
              role="tab"
              data-mode="month"
              aria-selected="true"
              class="is-active"
            >
              本月
            </button>
            <button type="button" role="tab" data-mode="all" aria-selected="false">
              五年全景
            </button>
          </div>
        </div>

        {/* Focused single-month view (default) */}
        <div class="journal-month-focus">
          <div class="journal-month-nav">
            <button type="button" class="journal-month-prev" aria-label="上个月">
              ‹
            </button>
            <span class="journal-month-title">{START_YEAR}年1月</span>
            <button type="button" class="journal-month-next" aria-label="下个月">
              ›
            </button>
            <button type="button" class="journal-month-today">
              回到今天
            </button>
          </div>
          <div class="journal-cal-weekdays" aria-hidden="true">
            {WEEKDAY_HEADERS.map((w) => (
              <span>{w}</span>
            ))}
          </div>
          <div class="journal-cal-grid"></div>
        </div>

        {/* Full five-year grid (also serves as the source of truth for dates & links) */}
        <div class="journal-all-years">
          {YEARS.map((year) => (
            <div class="journal-year">
              <span class="journal-year-label">{year}</span>
              <div class="journal-months">
                {MONTHS.map((month) => (
                  <div class="journal-month">
                    {Array.from({ length: daysInMonth(year, month) }, (_, i) => {
                      const date = isoDate(year, month, i + 1)
                      const log = byDate.get(date)
                      if (!log) return <i data-date={date}></i>
                      const title = bareTitle(log.file.frontmatter!.title)
                      const label = `${longDate(date)}：${title}`
                      return (
                        <a
                          data-date={date}
                          data-title={title}
                          href={link(log.file.slug!)}
                          title={label}
                          aria-label={label}
                        ></a>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section class="journal-recent">
        <div class="journal-section-head">
          <h2>最近的记录</h2>
          <a class="journal-more" href={link("becoming/daily-log.base")}>
            查看全部 →
          </a>
        </div>
        <ol>
          {logs.slice(0, RECENT).map(({ file, date }) => (
            <li>
              <a href={link(file.slug!)}>
                <time dateTime={date}>{longDate(date)}</time>
                <span class="journal-recent-title">{bareTitle(file.frontmatter!.title)}</span>
                {file.frontmatter!.summary ? (
                  <span class="journal-recent-summary">{String(file.frontmatter!.summary)}</span>
                ) : null}
              </a>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

// Client-side: compute "today", render the focused month calendar from the DOM data,
// and wire up the month/5-year toggle and prev/next month controls.
JournalHome.afterDOMLoaded = `
document.addEventListener("nav", () => {
  const years = document.querySelector(".journal-years")
  if (!years) return

  const START_Y = ${START_YEAR}
  const END_Y = ${END_YEAR}
  const now = new Date()
  const todayY = now.getFullYear()
  const todayM = now.getMonth() + 1
  const todayD = now.getDate()
  const todayIdx =
    Math.round((Date.UTC(todayY, todayM - 1, todayD) - Date.UTC(START_Y, 0, 1)) / 86400000) + 1
  const pad = (n) => String(n).padStart(2, "0")
  const todayIso = todayY + "-" + pad(todayM) + "-" + pad(todayD)

  // Mark past/today on the five-year grid and index all written logs by date
  const logsByDate = new Map()
  const cells = years.querySelectorAll(".journal-month > *")
  cells.forEach((cell, i) => {
    cell.classList.toggle("is-past", i + 1 < todayIdx)
    cell.classList.toggle("is-today", i + 1 === todayIdx)
    if (cell.tagName === "A") {
      logsByDate.set(cell.dataset.date, {
        href: cell.getAttribute("href"),
        title: cell.dataset.title || "",
        label: cell.getAttribute("title") || "",
      })
    }
  })

  if (todayIdx >= 1 && todayIdx <= cells.length) {
    const dayEl = years.querySelector(".journal-day")
    if (dayEl) dayEl.textContent = "第 " + todayIdx + " 天"
  }

  // Clamp initial focused month into [START_Y-01, END_Y-12]
  let curY = todayY
  let curM = todayM
  if (curY < START_Y) { curY = START_Y; curM = 1 }
  if (curY > END_Y) { curY = END_Y; curM = 12 }

  const titleEl = years.querySelector(".journal-month-title")
  const gridEl = years.querySelector(".journal-cal-grid")
  const prevBtn = years.querySelector(".journal-month-prev")
  const nextBtn = years.querySelector(".journal-month-next")
  const todayBtn = years.querySelector(".journal-month-today")

  const renderMonth = () => {
    if (!gridEl || !titleEl) return
    titleEl.textContent = curY + "年" + curM + "月"
    if (prevBtn) prevBtn.disabled = curY === START_Y && curM === 1
    if (nextBtn) nextBtn.disabled = curY === END_Y && curM === 12
    const atDefault = curY === Math.min(Math.max(todayY, START_Y), END_Y) &&
      curM === (todayY < START_Y ? 1 : todayY > END_Y ? 12 : todayM)
    if (todayBtn) todayBtn.style.visibility = atDefault ? "hidden" : "visible"

    const firstDow = (new Date(Date.UTC(curY, curM - 1, 1)).getUTCDay() + 6) % 7 // Mon=0..Sun=6
    const total = new Date(Date.UTC(curY, curM, 0)).getUTCDate()
    gridEl.innerHTML = ""

    for (let k = 0; k < firstDow; k++) {
      const blank = document.createElement("span")
      blank.className = "journal-cal-blank"
      gridEl.appendChild(blank)
    }

    for (let d = 1; d <= total; d++) {
      const iso = curY + "-" + pad(curM) + "-" + pad(d)
      const log = logsByDate.get(iso)
      const isToday = iso === todayIso
      const isPast = iso < todayIso

      const el = document.createElement(log ? "a" : "div")
      el.className = "journal-cal-day" +
        (log ? " is-written" : "") +
        (isToday ? " is-today" : "") +
        (!log && isPast ? " is-past" : "")
      if (log) {
        el.href = log.href
        el.title = log.label
        el.setAttribute("aria-label", log.label)
      }

      const num = document.createElement("span")
      num.className = "journal-cal-num"
      num.textContent = String(d)
      el.appendChild(num)

      if (log && log.title) {
        const note = document.createElement("span")
        note.className = "journal-cal-note"
        note.textContent = log.title
        el.appendChild(note)
      }
      gridEl.appendChild(el)
    }
  }

  prevBtn?.addEventListener("click", () => {
    if (curY === START_Y && curM === 1) return
    curM -= 1
    if (curM < 1) { curM = 12; curY -= 1 }
    renderMonth()
  })

  nextBtn?.addEventListener("click", () => {
    if (curY === END_Y && curM === 12) return
    curM += 1
    if (curM > 12) { curM = 1; curY += 1 }
    renderMonth()
  })

  todayBtn?.addEventListener("click", () => {
    curY = Math.min(Math.max(todayY, START_Y), END_Y)
    curM = todayY < START_Y ? 1 : todayY > END_Y ? 12 : todayM
    renderMonth()
  })

  const tabs = years.querySelectorAll(".journal-view-toggle button")
  const setMode = (mode) => {
    years.setAttribute("data-view", mode)
    tabs.forEach((btn) => {
      const active = btn.dataset.mode === mode
      btn.classList.toggle("is-active", active)
      btn.setAttribute("aria-selected", active ? "true" : "false")
    })
  }
  tabs.forEach((btn) => btn.addEventListener("click", () => setMode(btn.dataset.mode)))

  renderMonth()
})
`

export default (() => JournalHome) satisfies QuartzComponentConstructor
