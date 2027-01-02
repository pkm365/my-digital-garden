import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { FullSlug, SimpleSlug, resolveRelative, simplifySlug } from "../../util/path"

/** Right-sidebar bidirectional links panel: Outgoing links + Backlinks. */
const LinksPanel = (() => {
  const Component: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
    if (!fileData.slug) return null
    const currentSimple = simplifySlug(fileData.slug)

    const bySimple = new Map<SimpleSlug, (typeof allFiles)[number]>()
    for (const f of allFiles) {
      if ((f as { unlisted?: boolean }).unlisted === true || !f.slug) continue
      bySimple.set(simplifySlug(f.slug), f)
    }

    // Outgoing: internal links referenced by the current note that exist in the site
    const outgoingSet = new Set<SimpleSlug>()
    const outgoing: (typeof allFiles)[number][] = []
    for (const target of fileData.links ?? []) {
      if (target === currentSimple || outgoingSet.has(target)) continue
      const match = bySimple.get(target)
      if (match) {
        outgoingSet.add(target)
        outgoing.push(match)
      }
    }

    // Incoming (Backlinks): other published notes linking to the current note
    const incoming = allFiles.filter(
      (f) =>
        (f as { unlisted?: boolean }).unlisted !== true &&
        f.slug &&
        simplifySlug(f.slug) !== currentSimple &&
        f.links?.includes(currentSimple),
    )

    return (
      <section class={`being-links ${displayClass ?? ""}`.trim()} aria-label="进出链">
        <div class="being-links-group">
          <div class="being-links-head">
            <h3>链入</h3>
            <span class="being-links-count">{incoming.length}</span>
          </div>
          {incoming.length > 0 ? (
            <ul>
              {incoming.map((f) => (
                <li>
                  <a href={resolveRelative(fileData.slug!, f.slug as FullSlug)} class="internal">
                    {f.frontmatter?.title ?? f.slug}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p class="being-links-empty">暂无链入</p>
          )}
        </div>

        <div class="being-links-group">
          <div class="being-links-head">
            <h3>链出</h3>
            <span class="being-links-count">{outgoing.length}</span>
          </div>
          {outgoing.length > 0 ? (
            <ul>
              {outgoing.map((f) => (
                <li>
                  <a href={resolveRelative(fileData.slug!, f.slug as FullSlug)} class="internal">
                    {f.frontmatter?.title ?? f.slug}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p class="being-links-empty">暂无链出</p>
          )}
        </div>
      </section>
    )
  }

  return Component
}) satisfies QuartzComponentConstructor

export default LinksPanel
