import fs from "fs"
import path from "path"
import { QuartzPluginData } from "../../plugins/vfile"
import { Log, START_YEAR, isoDate } from "./journal"

export const GOALS_SLUG = "becoming/goals"

export type ActivityDay = {
  writing?: boolean
  build?: boolean
  exercise?: boolean
  writingWords?: number
  githubCommits?: number
  [key: string]: unknown
}

export type ActivityMap = Record<string, ActivityDay>

export function loadActivityMap(filePath = path.join(process.cwd(), "content", "data", "activity.json")): ActivityMap {
  try {
    if (!fs.existsSync(filePath)) return {}
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"))
    return parsed && typeof parsed === "object" ? (parsed as ActivityMap) : {}
  } catch {
    return {}
  }
}

export type GoalConfig = {
  id: string
  label: string
  target: number
  unit: string
  auto?: string
  manual?: number
  note?: string
}

export type GoalItem = GoalConfig & {
  autoCount: number
  manualCount: number
  current: number
  percent: number
}

export type HabitConfig = {
  key: string
  label: string
  note?: string
}

export type HabitCell = {
  date: string
  done: boolean
  slug?: string
}

export type HabitRow = HabitConfig & {
  cells: HabitCell[]
  doneCount: number
  streak: number
}

export type Principle = {
  title: string
  detail?: string
}

export type NorthStar = {
  positioning?: string
  avoid?: string
  principles: Principle[]
}

export const DEFAULT_GOALS: GoalConfig[] = [
  {
    id: "articles",
    label: "专业文章",
    target: 250,
    unit: "篇",
    auto: "article",
    manual: 0,
    note: "有独立思考的原创专业文章",
  },
  {
    id: "demos",
    label: "AI 与数字化原型",
    target: 50,
    unit: "个",
    auto: "demo",
    manual: 0,
    note: "可演示的制造业数字化与 AI 应用原型",
  },
  {
    id: "cases",
    label: "实践行业案例",
    target: 20,
    unit: "个",
    auto: "case",
    manual: 0,
    note: "经过实践验证、脱敏沉淀的真实案例",
  },
  {
    id: "methods",
    label: "专业方法论",
    target: 5,
    unit: "套",
    auto: "method",
    manual: 0,
    note: "可复用的个人咨询与数字化方法论体系",
  },
  {
    id: "products",
    label: "产品或服务体系",
    target: 1,
    unit: "套",
    auto: "product",
    manual: 0,
    note: "具备持续商业价值的标准化产品或服务",
  },
]

export const DEFAULT_HABITS: HabitConfig[] = [
  { key: "_log", label: "每日记录", note: "写下当日行动与思考" },
  { key: "writing", label: "专业写作", note: "在每日记录 frontmatter 写 writing: true" },
  { key: "build", label: "AI / 原型实验", note: "在每日记录 frontmatter 写 build: true" },
  { key: "exercise", label: "运动与体能", note: "在每日记录 frontmatter 写 exercise: true" },
]

export function findGoalsFile(files: QuartzPluginData[]): QuartzPluginData | undefined {
  return files.find((f) => f.slug === GOALS_SLUG)
}

function isTruthyMetric(value: unknown): boolean {
  if (typeof value === "boolean") return value
  if (typeof value === "number") return value > 0
  if (typeof value === "string") {
    const v = value.trim().toLowerCase()
    return v === "true" || v === "yes" || v === "1" || v === "✓" || v === "done"
  }
  return false
}

/** Count five-year asset progress from frontmatter `kind` + manual counts in `becoming/goals`. */
export function computeGoalLedger(
  files: QuartzPluginData[],
  goalsFile?: QuartzPluginData,
): GoalItem[] {
  const fm = (goalsFile?.frontmatter ?? {}) as Record<string, unknown>
  const raw = Array.isArray(fm.goals) ? (fm.goals as GoalConfig[]) : DEFAULT_GOALS
  const publicFiles = files.filter((f) => (f as { unlisted?: boolean }).unlisted !== true)

  return raw.map((g) => {
    const autoCount = g.auto
      ? publicFiles.filter((f) => {
          const kind = (f.frontmatter as Record<string, unknown> | undefined)?.kind
          if (Array.isArray(kind)) return kind.includes(g.auto)
          return kind === g.auto
        }).length
      : 0
    const manualCount = typeof g.manual === "number" && Number.isFinite(g.manual) ? g.manual : 0
    const current = Math.max(0, autoCount + manualCount)
    const target = Math.max(1, Number(g.target) || 1)
    const percent = Math.min(100, Math.round((current / target) * 100))
    return { ...g, target, autoCount, manualCount, current, percent }
  })
}

export function readNorthStar(goalsFile?: QuartzPluginData): NorthStar {
  const fm = (goalsFile?.frontmatter ?? {}) as Record<string, unknown>
  const ns = (fm.north_star ?? {}) as Record<string, unknown>
  const principles = Array.isArray(ns.principles)
    ? (ns.principles as Principle[]).filter((p) => p && typeof p.title === "string")
    : []
  return {
    positioning: typeof ns.positioning === "string" ? ns.positioning : undefined,
    avoid: typeof ns.avoid === "string" ? ns.avoid : undefined,
    principles,
  }
}

function addDays(iso: string, delta: number): string {
  const t = Date.parse(`${iso}T00:00:00Z`) + delta * 86_400_000
  const d = new Date(t)
  return isoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
}

function extractFileIsoDate(file: QuartzPluginData): string | undefined {
  const fm = (file.frontmatter ?? {}) as Record<string, unknown>
  const fmDate = fm.date
  const rawDate =
    fmDate instanceof Date
      ? fmDate.toISOString().slice(0, 10)
      : typeof fmDate === "string"
        ? fmDate
        : ""
  const name = (file.relativePath as string | undefined)?.split("/").pop() ?? ""
  for (const text of [rawDate, name]) {
    const iso = /\d{4}-\d{2}-\d{2}/.exec(text)?.[0]
    if (iso) return iso
  }
  const d = file.dates?.created ?? file.dates?.modified
  if (d instanceof Date && !isNaN(d.getTime())) {
    return isoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
  }
  return undefined
}

function hasKind(file: QuartzPluginData, target: string): boolean {
  const kind = (file.frontmatter as Record<string, unknown> | undefined)?.kind
  if (Array.isArray(kind)) return kind.includes(target)
  return kind === target
}

/** Build a rolling N-day habit matrix ending on `anchorIso` (defaults to latest log or experiment start). */
export function computeHabitMatrix(
  logs: Log[],
  goalsFile?: QuartzPluginData,
  anchorIso?: string,
  windowDays = 30,
  allFiles: QuartzPluginData[] = [],
  activityMap?: ActivityMap,
): { startDate: string; endDate: string; rows: HabitRow[] } {
  const fm = (goalsFile?.frontmatter ?? {}) as Record<string, unknown>
  const habits = Array.isArray(fm.habits) ? (fm.habits as HabitConfig[]) : DEFAULT_HABITS
  const activity = activityMap ?? {}

  // A day can hold several logs (e.g. a hand-drawn journal plus the
  // auto-synced health log); a habit counts if ANY of them marks it.
  const byDate = new Map<string, Log[]>()
  for (const log of logs) {
    const day = byDate.get(log.date)
    if (day) day.push(log)
    else byDate.set(log.date, [log])
  }

  // Auto-detect site notes published on a given date for writing (kind: article) and build (kind: demo / type: experiment)
  const autoArticleDates = new Map<string, string>()
  const autoBuildDates = new Map<string, string>()
  for (const file of allFiles) {
    if ((file as { unlisted?: boolean }).unlisted === true || !file.slug) continue
    const iso = extractFileIsoDate(file)
    if (!iso) continue
    if (hasKind(file, "article")) autoArticleDates.set(iso, file.slug)
    if (hasKind(file, "demo") || file.frontmatter?.type === "experiment") {
      autoBuildDates.set(iso, file.slug)
    }
  }
  const today = new Date()
  const buildIso = isoDate(today.getFullYear(), today.getMonth() + 1, today.getDate())
  const experimentStart = `${START_YEAR}-01-01`
  const latestLog = logs[0]?.date
  const latestActivity = Object.keys(activity).sort().pop()
  const endDate =
    anchorIso ??
    [experimentStart, buildIso, latestLog, latestActivity]
      .filter((d): d is string => Boolean(d))
      .sort()
      .pop()!

  const dates = Array.from({ length: windowDays }, (_, i) =>
    addDays(endDate, -(windowDays - 1 - i)),
  )

  const rows: HabitRow[] = habits.map((habit) => {
    const cells: HabitCell[] = dates.map((date) => {
      const dayLogs = byDate.get(date) ?? []
      const ext = activity[date]

      if (habit.key === "_log") {
        return dayLogs.length > 0 ? { date, done: true, slug: dayLogs[0].file.slug } : { date, done: false }
      }

      const logHit = dayLogs.find((log) =>
        isTruthyMetric(((log.file.frontmatter ?? {}) as Record<string, unknown>)[habit.key]),
      )
      const fromActivity = Boolean(ext && isTruthyMetric(ext[habit.key]))
      const autoSlug =
        habit.key === "writing"
          ? autoArticleDates.get(date)
          : habit.key === "build"
            ? autoBuildDates.get(date)
            : undefined
      const done = Boolean(logHit) || fromActivity || Boolean(autoSlug)
      const slug = autoSlug ?? logHit?.file.slug ?? dayLogs[0]?.file.slug
      return { date, done, slug: done ? slug : undefined }
    })

    const doneCount = cells.filter((c) => c.done).length
    let streak = 0
    for (let i = cells.length - 1; i >= 0; i--) {
      if (cells[i].done) streak++
      else break
    }
    return { ...habit, cells, doneCount, streak }
  })

  return { startDate: dates[0], endDate, rows }
}
