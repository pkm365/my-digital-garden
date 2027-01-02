import { FullSlug, resolveRelative } from "../../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { dailyLogs, longDate } from "./journal"
import {
  GOALS_SLUG,
  computeGoalLedger,
  computeHabitMatrix,
  readNorthStar,
} from "./metrics"

/**
 * Full goals & daily metrics page (`becoming/goals`):
 * 1. North Star (Intellectual Signature & 5 core viewpoints)
 * 2. Five-Year Asset Ledger (2027–2031)
 * 3. Rolling 30-day Daily Habit Matrix
 */
const GoalsDashboard: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  if (fileData.slug !== GOALS_SLUG) return null

  const northStar = readNorthStar(fileData)
  const ledger = computeGoalLedger(allFiles, fileData)
  const logs = dailyLogs(allFiles)
  const { startDate, endDate, rows } = computeHabitMatrix(logs, fileData)
  const link = (slug: string) => resolveRelative(fileData.slug!, slug as FullSlug)

  return (
    <div class="goals-board">
      {(northStar.positioning || northStar.avoid || northStar.principles.length > 0) && (
        <section class="goals-section goals-northstar" aria-label="思想指纹与核心观点">
          <div class="goals-section-head">
            <h2>思想指纹 · 北极星</h2>
            <span class="goals-meta">Intellectual Signature</span>
          </div>

          {northStar.positioning && <p class="goals-positioning">{northStar.positioning}</p>}

          {northStar.avoid && (
            <div class="goals-avoid">
              <span class="goals-kicker">我想帮助别人避免</span>
              <p>{northStar.avoid}</p>
            </div>
          )}

          {northStar.principles.length > 0 && (
            <ol class="goals-principles">
              {northStar.principles.map((p, idx) => (
                <li>
                  <span class="goals-num">{String(idx + 1).padStart(2, "0")}</span>
                  <div class="goals-principle-body">
                    <strong>{p.title}</strong>
                    {p.detail && <span>{p.detail}</span>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      <section class="goals-section goals-ledger" aria-label="五年资产账本">
        <div class="goals-section-head">
          <h2>五年资产账本</h2>
          <span class="goals-meta">2027 — 2031 · 45 岁到 50 岁</span>
        </div>

        <div class="goals-ledger-list">
          {ledger.map((item) => (
            <div class="goals-ledger-row">
              <div class="goals-ledger-main">
                <span class="goals-ledger-label">{item.label}</span>
                {item.note && <span class="goals-ledger-note">{item.note}</span>}
              </div>
              <div class="goals-ledger-metric">
                <span class="goals-ledger-count">
                  <strong>{item.current}</strong>
                  <span>
                    / {item.target} {item.unit}
                  </span>
                </span>
                <span class="goals-ledger-pct">{item.percent}%</span>
              </div>
              <div class="goals-bar" aria-hidden="true">
                <span style={`width: ${item.percent}%`}></span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section class="goals-section goals-habits" aria-label="近 30 天日常监控">
        <div class="goals-section-head">
          <h2>日常监控 · 近 30 天</h2>
          <span class="goals-meta">
            {startDate} — {endDate}
          </span>
        </div>

        <div class="goals-habit-list">
          {rows.map((row) => (
            <div class="goals-habit-row">
              <div class="goals-habit-info">
                <span class="goals-habit-label">{row.label}</span>
                <span class="goals-habit-stat">
                  {row.doneCount} / {row.cells.length} 天
                  {row.streak > 1 ? ` · 连续 ${row.streak} 天` : ""}
                </span>
              </div>
              <div class="goals-habit-cells" role="list" aria-label={`${row.label} 近 30 天记录`}>
                {row.cells.map((cell, idx) => {
                  const isLast = idx === row.cells.length - 1
                  const cls = [
                    "goals-habit-cell",
                    cell.done ? "is-done" : "",
                    isLast ? "is-anchor" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")
                  const title = `${longDate(cell.date)} · ${row.label}：${cell.done ? "已完成" : "未记录"}`
                  if (cell.slug && cell.done) {
                    return (
                      <a
                        class={cls}
                        href={link(cell.slug)}
                        title={title}
                        aria-label={title}
                      ></a>
                    )
                  }
                  return <i class={cls} title={title} aria-label={title}></i>
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default (() => GoalsDashboard) satisfies QuartzComponentConstructor
