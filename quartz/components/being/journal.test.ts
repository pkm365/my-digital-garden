import test, { describe } from "node:test"
import assert from "node:assert"
import { QuartzPluginData } from "../../plugins/vfile"
import { TOTAL_DAYS, bareTitle, dailyLogs, dayNumber, daysInMonth, longDate } from "./journal"
import { computeGoalLedger, computeHabitMatrix, healthSeries } from "./metrics"

const note = (name: string, type = "log", extra = {}) =>
  ({
    relativePath: `becoming/${name}.md`,
    frontmatter: { title: name, type },
    ...extra,
  }) as unknown as QuartzPluginData

describe("five-year journal", () => {
  test("counts days across the leap year", () => {
    assert.strictEqual(TOTAL_DAYS, 1826)
    assert.strictEqual(dayNumber("2026-12-31"), 0)
    assert.strictEqual(dayNumber("2027-01-01"), 1)
    assert.strictEqual(dayNumber("2028-03-01"), 365 + 31 + 29 + 1)
    assert.strictEqual(dayNumber("2031-12-31"), 1826)
    assert.strictEqual(daysInMonth(2028, 2), 29)
  })

  test("formats dates and titles", () => {
    assert.strictEqual(longDate("2027-01-01"), "2027年1月1日 周五")
    assert.strictEqual(bareTitle("2027-01-01 启动"), "启动")
    assert.strictEqual(bareTitle("2027-01-01"), "2027-01-01")
  })

  test("lists public daily logs, newest first", () => {
    const logs = dailyLogs([
      note("2027-01-01 a"),
      note("2027-01-03 b"),
      note("2027-01-02 c", "experiment"),
      note("2027-01-04 d", "log", { unlisted: true }),
      note("没有日期"),
    ])
    assert.deepStrictEqual(
      logs.map((l) => l.date),
      ["2027-01-03", "2027-01-01"],
    )
  })

  test("computes five-year goal ledger from auto kind + manual counts", () => {
    const goalsFile = {
      slug: "becoming/goals",
      frontmatter: {
        goals: [
          { id: "articles", label: "专业文章", target: 250, unit: "篇", auto: "article", manual: 3 },
          { id: "demos", label: "AI 原型", target: 50, unit: "个", auto: "demo", manual: 0 },
        ],
      },
    } as unknown as QuartzPluginData
    const files = [
      goalsFile,
      { frontmatter: { kind: "article" } } as unknown as QuartzPluginData,
      { frontmatter: { kind: ["article", "demo"] } } as unknown as QuartzPluginData,
      { frontmatter: { kind: "article" }, unlisted: true } as unknown as QuartzPluginData,
    ]
    const ledger = computeGoalLedger(files, goalsFile)
    assert.strictEqual(ledger[0].autoCount, 2)
    assert.strictEqual(ledger[0].current, 5)
    assert.strictEqual(ledger[0].percent, 2)
    assert.strictEqual(ledger[1].current, 1)
  })

  test("computes 30-day rolling habit matrix and streaks", () => {
    const files = [
      {
        slug: "becoming/2027-01-01",
        relativePath: "becoming/2027-01-01.md",
        frontmatter: { title: "2027-01-01", type: "log", writing: true, build: false },
      },
      {
        slug: "becoming/2027-01-02",
        relativePath: "becoming/2027-01-02.md",
        frontmatter: { title: "2027-01-02", type: "log", writing: true, build: true },
      },
    ] as unknown as QuartzPluginData[]
    const logs = dailyLogs(files)
    const matrix = computeHabitMatrix(logs, undefined, "2027-01-02", 5)
    assert.strictEqual(matrix.startDate, "2026-12-29")
    assert.strictEqual(matrix.endDate, "2027-01-02")
    const logRow = matrix.rows.find((r) => r.key === "_log")!
    const writeRow = matrix.rows.find((r) => r.key === "writing")!
    const buildRow = matrix.rows.find((r) => r.key === "build")!
    assert.strictEqual(logRow.doneCount, 2)
    assert.strictEqual(logRow.streak, 2)
    assert.strictEqual(writeRow.doneCount, 2)
    assert.strictEqual(writeRow.streak, 2)
    assert.strictEqual(buildRow.doneCount, 1)
    assert.strictEqual(buildRow.streak, 1)
  })

  test("merges several logs on the same day for habits", () => {
    const files = [
      {
        slug: "becoming/flash-2027-01-02",
        relativePath: "becoming/flash-2027-01-02.md",
        frontmatter: { title: "2027-01-02 手绘日记", type: "log", exercise: false },
      },
      {
        slug: "becoming/2027-01-02-health",
        relativePath: "becoming/2027-01-02-health.md",
        frontmatter: { title: "2027-01-02 运动与步数", type: "log", exercise: true },
      },
    ] as unknown as QuartzPluginData[]
    const matrix = computeHabitMatrix(dailyLogs(files), undefined, "2027-01-02", 5)
    const exerciseRow = matrix.rows.find((r) => r.key === "exercise")!
    assert.strictEqual(exerciseRow.doneCount, 1)
    assert.strictEqual(exerciseRow.cells.at(-1)?.slug, "becoming/2027-01-02-health")
  })
  test("extracts health series from activity map", () => {
    const series = healthSeries({
      "2027-01-01": { build: true, steps: 4836, hrv_ms: 40.6, vo2_max: 38.24 },
      "2027-01-02": { exercise: true, steps: 17508, vo2_max: 38.59, workouts: ["跑步"] },
      "2027-01-03": { build: true },
    })
    assert.strictEqual(series.length, 2)
    assert.strictEqual(series[0].exercise, false)
    assert.strictEqual(series[1].exercise, true)
    assert.strictEqual(series[1].vo2, 38.59)
  })
})
