import { resolveRelative } from "../../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { Log, bareTitle, dailyLogs, logDate } from "./journal"

/** Previous / next day at the end of a daily log. */
const LogPager: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  if (!logDate(fileData)) return null
  const logs = dailyLogs(allFiles)
  const at = logs.findIndex((log) => log.file.slug === fileData.slug)
  if (at === -1) return null

  const side = (log: Log | undefined, label: string, rel: "prev" | "next") =>
    log && (
      <a
        class={`log-pager-${rel}`}
        rel={rel}
        href={resolveRelative(fileData.slug!, log.file.slug!)}
      >
        <span>{label}</span>
        {bareTitle(log.file.frontmatter!.title)}
      </a>
    )
  const older = side(logs[at + 1], "前一篇", "prev")
  const newer = side(logs[at - 1], "后一篇", "next")
  if (!older && !newer) return null

  return (
    <nav class="log-pager" aria-label="前后记录">
      {older}
      {newer}
    </nav>
  )
}

export default (() => LogPager) satisfies QuartzComponentConstructor
