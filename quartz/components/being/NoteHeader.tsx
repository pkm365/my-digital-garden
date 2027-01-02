import { FullSlug, resolveRelative, slugTag } from "../../util/path"
import { realDate } from "../../util/dates"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { TOTAL_DAYS, bareTitle, dayNumber, isoDate, logDate, longDate } from "./journal"

type Options = { titles: Record<string, string> }

/**
 * One header for every inner page: a line of context, the title, and the tags. `titles` names
 * pages that can't carry a title themselves (a .base file's page is titled after the file).
 */
export default ((opts: Options) => {
  const NoteHeader: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
    if (fileData.slug === "index") return null

    const fm = (fileData.frontmatter ?? {}) as Record<string, unknown>
    const title = opts.titles[fileData.slug!] ?? String(fm.title ?? "")
    const tags = Array.isArray(fm.tags) ? (fm.tags as string[]) : []
    const date = logDate(fileData)

    const facts: string[] = []
    if (date) {
      const n = dayNumber(date)
      facts.push(longDate(date))
      if (n >= 1 && n <= TOTAL_DAYS) facts.push(`第 ${n} 天`)
      if (fm.mood) facts.push(String(fm.mood))
    } else if (fm.type === "experiment") {
      for (const value of ["实验", fm.status, fm.area]) if (value) facts.push(String(value))
    } else {
      const modified = fileData.relativePath ? realDate(fileData, "modified") : undefined
      if (modified) {
        const iso = isoDate(modified.getFullYear(), modified.getMonth() + 1, modified.getDate())
        facts.push(`更新于 ${longDate(iso).split(" ")[0]}`)
      }
    }

    return (
      <header class="note-header">
        {facts.length > 0 && (
          <p class="note-facts">
            {facts.map((fact) => (
              <span>{fact}</span>
            ))}
          </p>
        )}
        <h1 class="article-title">{date ? bareTitle(title) : title}</h1>
        {tags.length > 0 && (
          <ul class="note-tags">
            {tags.map((tag) => (
              <li>
                <a
                  class="internal tag-link"
                  href={resolveRelative(fileData.slug!, `tags/${slugTag(tag)}` as FullSlug)}
                >
                  {tag}
                </a>
              </li>
            ))}
          </ul>
        )}
      </header>
    )
  }

  return NoteHeader
}) satisfies QuartzComponentConstructor<Options>
