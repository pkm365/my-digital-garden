import { FullSlug, joinSegments, pathToRoot, resolveRelative } from "../../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { dailyLogs, longDate } from "./journal"
import {
  GOALS_SLUG,
  TIERS,
  computeGoalLedger,
  computeHabitMatrix,
  computeProgression,
  healthSeries,
  loadActivityMap,
} from "./metrics"

/**
 * Full goals & daily metrics page (`becoming/goals`):
 * 1. Lucid Being Progression (8-tier gamified avatar & XP)
 * 2. Five-Year Asset Ledger (2027–2031)
 * 3. Rolling 30-day Daily Habit Matrix
 */
const GoalsDashboard: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  if (fileData.slug !== GOALS_SLUG) return null

  const baseDir = pathToRoot(fileData.slug!)
  const ledger = computeGoalLedger(allFiles, fileData)
  const logs = dailyLogs(allFiles)
  const activity = loadActivityMap()
  const prog = computeProgression(allFiles, logs, fileData, activity)
  const { startDate, endDate, rows } = computeHabitMatrix(
    logs,
    fileData,
    undefined,
    30,
    allFiles,
    activity,
  )
  const link = (slug: string) => resolveRelative(fileData.slug!, slug as FullSlug)
  const health = healthSeries(activity)
  const latestHealth = health.at(-1)
  const latestRun = [...health].reverse().find((d) => d.workouts.length > 0)
  const vo2Target = 40
  const spark = (values: (number | undefined)[], w = 260, h = 36) => {
    const nums = values.filter((v): v is number => v !== undefined)
    if (nums.length < 2) return null
    // pad the domain so a two-point series does not exaggerate into a cliff
    const rawMin = Math.min(...nums)
    const rawMax = Math.max(...nums)
    const pad = (rawMax - rawMin) * 0.6 || Math.abs(rawMax) * 0.05 || 1
    const min = rawMin - pad
    const max = rawMax + pad
    const span = max - min
    const pts = values
      .map((v, i) =>
        v === undefined
          ? null
          : `${((i / Math.max(1, values.length - 1)) * w).toFixed(1)},${(h - 3 - ((v - min) / span) * (h - 6)).toFixed(1)}`,
      )
      .filter(Boolean)
      .join(" ")
    return (
      <svg class="health-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
        <polyline points={pts} fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke" />
      </svg>
    )
  }
  const recent = health.slice(-30)

  return (
    <div class="goals-board">
      <section class="goals-section goals-progression" aria-label="Lucid Being 成长段位">
        <div class="goals-section-head">
          <h2>成长段位 · Lucid Being</h2>
          <span class="goals-meta">
            LV.{prog.currentTier.level} · {prog.currentTier.roman} {prog.currentTier.en}
          </span>
        </div>

        <div class="tier-hero">
          <img
            class="tier-hero-token"
            src={joinSegments(baseDir, prog.currentTier.image)}
            alt={`${prog.currentTier.roman} ${prog.currentTier.zh}`}
            width="108"
            height="108"
          />
          <div class="tier-hero-info">
            <div class="tier-hero-title">
              <strong>
                {prog.currentTier.roman} · {prog.currentTier.zh}
              </strong>
              <span class="tier-hero-sub">{prog.currentTier.tagline}</span>
            </div>
            <div class="tier-hero-xp-row">
              <span class="tier-xp-now">
                <b>{prog.xp}</b> XP
              </span>
              <span class="tier-xp-next">
                {prog.nextTier
                  ? `距 ${prog.nextTier.roman} · ${prog.nextTier.zh}（${prog.nextTier.minXp} XP）还差 ${prog.xpToNext} XP`
                  : "已解锁最高段位 · Eternity"}
              </span>
            </div>
            <div class="goals-bar tier-bar" aria-hidden="true">
              <span style={`width: ${prog.progressPercent}%`}></span>
            </div>
            <div class="tier-breakdown">
              <span>日记 +{prog.breakdown.logs}</span>
              <span>写作 +{prog.breakdown.writing}</span>
              <span>工程 +{prog.breakdown.build}</span>
              <span>运动 +{prog.breakdown.exercise}</span>
              <span>作品 +{prog.breakdown.assets}</span>
            </div>
          </div>
        </div>

        <div class="tier-gallery" role="list" aria-label="八阶徽章图鉴">
          {TIERS.map((t) => {
            const unlocked = prog.xp >= t.minXp
            const isCurrent = t.level === prog.currentTier.level
            const cls = [
              "tier-badge",
              unlocked ? "is-unlocked" : "is-locked",
              isCurrent ? "is-current" : "",
            ]
              .filter(Boolean)
              .join(" ")
            return (
              <div
                class={cls}
                role="listitem"
                title={`${t.roman} · ${t.zh} (${t.en}) — 解锁门槛 ${t.minXp} XP · ${t.tagline}`}
              >
                <img
                  src={joinSegments(baseDir, t.image)}
                  alt={`${t.roman} ${t.zh}`}
                  width="56"
                  height="56"
                  loading="lazy"
                />
                <span class="tier-badge-name">
                  {t.roman} {t.zh}
                </span>
                <span class="tier-badge-xp">{t.minXp}</span>
              </div>
            )
          })}
        </div>
      </section>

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

      {latestHealth && (
        <section class="goals-section goals-health" aria-label="运动数据">
          <div class="goals-section-head">
            <h2>运动数据</h2>
            <span class="goals-meta">Apple Health 自动同步 · {latestHealth.date}</span>
          </div>

          <div class="health-cards">
            <div class="health-card">
              <span class="health-card-label">最大摄氧量</span>
              <span class="health-card-value">
                {latestHealth.vo2 !== undefined ? latestHealth.vo2.toFixed(1) : "—"}
                <small> ml/kg/min</small>
              </span>
              {latestHealth.vo2 !== undefined && (
                <div class="health-vo2-progress">
                  <div class="goals-bar" aria-hidden="true">
                    <span
                      style={`width: ${Math.min(100, (latestHealth.vo2 / vo2Target) * 100)}%`}
                    ></span>
                  </div>
                  <span class="health-card-note">
                    {latestHealth.vo2 >= vo2Target
                      ? `已达到 ${vo2Target} 目标`
                      : `目标 ${vo2Target} · 还差 ${(vo2Target - latestHealth.vo2).toFixed(1)}`}
                  </span>
                </div>
              )}
              {spark(recent.map((d) => d.vo2))}
            </div>

            <div class="health-card">
              <span class="health-card-label">步数</span>
              <span class="health-card-value">
                {latestHealth.steps !== undefined
                  ? latestHealth.steps.toLocaleString("zh-CN")
                  : "—"}
                <small> 步</small>
              </span>
              <span class="health-card-note">
                近 {recent.length} 天日均{" "}
                {Math.round(
                  recent.reduce((sum, d) => sum + (d.steps ?? 0), 0) /
                    Math.max(1, recent.filter((d) => d.steps !== undefined).length),
                ).toLocaleString("zh-CN")}{" "}
                步
              </span>
              {spark(recent.map((d) => d.steps))}
            </div>

            <div class="health-card">
              <span class="health-card-label">HRV</span>
              <span class="health-card-value">
                {latestHealth.hrv !== undefined ? Math.round(latestHealth.hrv) : "—"}
                <small> ms</small>
              </span>
              <span class="health-card-note">心率变异性 · 手表估算</span>
              {spark(recent.map((d) => d.hrv))}
            </div>
          </div>

          {latestRun && (
            <p class="health-latest-run">
              最近跑步 · {latestRun.date} · {latestRun.workouts.join("；")}
            </p>
          )}
        </section>
      )}
    </div>
  )
}

export default (() => GoalsDashboard) satisfies QuartzComponentConstructor
