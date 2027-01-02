import { QuartzPluginData } from "../../plugins/vfile"

/** The five-year experiment: 2027-01-01 to 2031-12-31, both included. */
export const START_YEAR = 2027
export const END_YEAR = 2031

const DAY_MS = 86_400_000
const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"]

// Calendar dates are handled in UTC throughout, so the build machine's time zone never shifts a day.
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

export const TOTAL_DAYS =
  Math.round((utc(`${END_YEAR}-12-31`) - utc(`${START_YEAR}-01-01`)) / DAY_MS) + 1

/** 1 on 2027-01-01; 0 or less before the experiment. */
export function dayNumber(iso: string): number {
  return Math.round((utc(iso) - utc(`${START_YEAR}-01-01`)) / DAY_MS) + 1
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

/** "2027年1月1日 周五" */
export function longDate(iso: string): string {
  const d = new Date(utc(iso))
  return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${WEEKDAYS[d.getUTCDay()]}`
}

/** The title without the leading date the file name carries. */
export function bareTitle(title: string): string {
  return title.replace(/^\d{4}-\d{2}-\d{2}\s*/, "") || title
}

/** The day a daily log is about: frontmatter date, or YYYY-MM-DD in file name / title. */
export function logDate(file: QuartzPluginData): string | undefined {
  if (file.frontmatter?.type !== "log") return undefined
  const fmDate = (file.frontmatter as Record<string, unknown> | undefined)?.date
  const rawDate =
    fmDate instanceof Date
      ? fmDate.toISOString().slice(0, 10)
      : typeof fmDate === "string"
        ? fmDate
        : ""
  const name = (file.relativePath as string | undefined)?.split("/").pop() ?? ""
  for (const text of [rawDate, name, file.frontmatter.title ?? ""]) {
    const iso = /\d{4}-\d{2}-\d{2}/.exec(text)?.[0]
    if (iso && !isNaN(utc(iso))) return iso
  }
  return undefined
}

export type Log = { file: QuartzPluginData; date: string }

/** Every public daily log, newest first. */
export function dailyLogs(files: QuartzPluginData[]): Log[] {
  return files
    .filter((file) => (file as { unlisted?: boolean }).unlisted !== true)
    .flatMap((file) => {
      const date = logDate(file)
      return date ? [{ file, date }] : []
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}
