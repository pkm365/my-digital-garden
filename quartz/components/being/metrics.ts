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
  // health sync (being-health/publish.py): running lights exercise,
  // the rest is tracking data shown on the dashboard
  steps?: number
  hrv_ms?: number
  vo2_max?: number
  vo2_max_date?: string
  workouts?: string[]
  [key: string]: unknown
}

export type HealthDay = {
  date: string
  steps?: number
  hrv?: number
  vo2?: number
  exercise: boolean
  workouts: string[]
}

/** Health series for the dashboard: every activity day carrying health data, oldest first. */
export function healthSeries(activity: ActivityMap): HealthDay[] {
  return Object.keys(activity)
    .sort()
    .flatMap((date) => {
      const day = activity[date]
      const hasHealth =
        day.steps !== undefined || day.hrv_ms !== undefined || day.vo2_max !== undefined
      if (!hasHealth) return []
      return [
        {
          date,
          steps: day.steps,
          hrv: day.hrv_ms,
          vo2: day.vo2_max,
          exercise: isTruthyMetric(day.exercise),
          workouts: Array.isArray(day.workouts) ? day.workouts : [],
        },
      ]
    })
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

export type TierDef = {
  level: number
  roman: string
  en: string
  zh: string
  minXp: number
  image: string
  tagline: string
}

export const TIERS: TierDef[] = [
  { level: 1, roman: "I", en: "Bronze", zh: "青铜", minXp: 0, image: "static/tiers/01-bronze.webp", tagline: "启程 · 记录第一天" },
  { level: 2, roman: "II", en: "Silver", zh: "白银", minXp: 300, image: "static/tiers/02-silver.webp", tagline: "起势 · 建立日更节奏" },
  { level: 3, roman: "III", en: "Gold", zh: "黄金", minXp: 1000, image: "static/tiers/03-gold.webp", tagline: "破局 · 90 天实验成型" },
  { level: 4, roman: "IV", en: "Platinum", zh: "铂金", minXp: 2500, image: "static/tiers/04-platinum.webp", tagline: "深耕 · 第一年复利显现" },
  { level: 5, roman: "V", en: "Diamond", zh: "钻石", minXp: 6000, image: "static/tiers/05-diamond.webp", tagline: "立言 · 思想体系成林" },
  { level: 6, roman: "VI", en: "Obsidian", zh: "黑曜", minXp: 12000, image: "static/tiers/06-obsidian.webp", tagline: "筑器 · 作品与原型成势" },
  { level: 7, roman: "VII", en: "Celestial", zh: "天穹", minXp: 22000, image: "static/tiers/07-celestial.webp", tagline: "跨越 · 独立影响力稳固" },
  { level: 8, roman: "VIII", en: "Eternity", zh: "永恒", minXp: 36000, image: "static/tiers/08-eternity.webp", tagline: "大成 · 五年作品圆满" },
]

export type Progression = {
  xp: number
  currentTier: TierDef
  nextTier?: TierDef
  progressPercent: number
  xpToNext: number
  breakdown: {
    logs: number
    writing: number
    build: number
    exercise: number
    assets: number
  }
}

const ASSET_XP: Record<string, number> = {
  articles: 60,
  demos: 120,
  cases: 200,
  methods: 500,
  products: 1500,
}

/** Compute gamified XP & 8-tier progression from all real logs, synced activity, and 5-year assets. */
export function computeProgression(
  allFiles: QuartzPluginData[],
  logs: Log[],
  goalsFile?: QuartzPluginData,
  activityMap?: ActivityMap,
): Progression {
  const activity = activityMap ?? {}
  const logDates = new Set<string>()
  const writingDates = new Set<string>()
  const buildDates = new Set<string>()
  const exerciseDates = new Set<string>()

  for (const log of logs) {
    logDates.add(log.date)
    const fm = (log.file.frontmatter ?? {}) as Record<string, unknown>
    if (isTruthyMetric(fm.writing)) writingDates.add(log.date)
    if (isTruthyMetric(fm.build)) buildDates.add(log.date)
    if (isTruthyMetric(fm.exercise)) exerciseDates.add(log.date)
  }

  for (const [date, day] of Object.entries(activity)) {
    if (isTruthyMetric(day.writing)) writingDates.add(date)
    if (isTruthyMetric(day.build)) buildDates.add(date)
    if (isTruthyMetric(day.exercise)) exerciseDates.add(date)
  }

  for (const file of allFiles) {
    if ((file as { unlisted?: boolean }).unlisted === true) continue
    const iso = extractFileIsoDate(file)
    if (!iso) continue
    if (hasKind(file, "article")) writingDates.add(iso)
    if (hasKind(file, "demo") || file.frontmatter?.type === "experiment") buildDates.add(iso)
  }

  const ledger = computeGoalLedger(allFiles, goalsFile)
  let assetsXp = 0
  for (const item of ledger) {
    assetsXp += item.current * (ASSET_XP[item.id] ?? 60)
  }

  const breakdown = {
    logs: logDates.size * 10,
    writing: writingDates.size * 15,
    build: buildDates.size * 20,
    exercise: exerciseDates.size * 10,
    assets: assetsXp,
  }
  const xp =
    breakdown.logs + breakdown.writing + breakdown.build + breakdown.exercise + breakdown.assets

  let currentIdx = 0
  for (let i = 0; i < TIERS.length; i++) {
    if (xp >= TIERS[i].minXp) currentIdx = i
  }
  const currentTier = TIERS[currentIdx]
  const nextTier = TIERS[currentIdx + 1]
  const xpToNext = nextTier ? Math.max(0, nextTier.minXp - xp) : 0
  const progressPercent = nextTier
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(((xp - currentTier.minXp) / (nextTier.minXp - currentTier.minXp)) * 100),
        ),
      )
    : 100

  return { xp, currentTier, nextTier, progressPercent, xpToNext, breakdown }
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
