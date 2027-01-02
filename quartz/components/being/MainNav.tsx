import { FullSlug, resolveRelative } from "../../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

type NavLink = { title: string; slug: string }
type NavGroup = { heading: string; links: NavLink[] }
type Options = { links: NavLink[]; groups?: NavGroup[] }

/** Primary navigation plus optional column groups in the left sidebar. */
export default ((opts: Options) => {
  const MainNav: QuartzComponent = ({ fileData }: QuartzComponentProps) => (
    <nav class="main-nav" aria-label="主导航">
      <div class="main-nav-primary">
        {opts.links.map(({ title, slug }) => (
          <a
            href={resolveRelative(fileData.slug!, slug as FullSlug)}
            aria-current={fileData.slug === slug ? "page" : undefined}
          >
            {title}
          </a>
        ))}
      </div>
      {opts.groups?.map((group) => (
        <div class="main-nav-group">
          <span class="main-nav-heading">{group.heading}</span>
          {group.links.map(({ title, slug }) => (
            <a
              href={resolveRelative(fileData.slug!, slug as FullSlug)}
              aria-current={fileData.slug === slug ? "page" : undefined}
            >
              {title}
            </a>
          ))}
        </div>
      ))}
    </nav>
  )
  return MainNav
}) satisfies QuartzComponentConstructor<Options>
