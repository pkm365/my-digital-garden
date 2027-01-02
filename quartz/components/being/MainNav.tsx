import { FullSlug, resolveRelative } from "../../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

type Options = { links: { title: string; slug: string }[] }

/** The few places that matter, above the full list of notes. */
export default ((opts: Options) => {
  const MainNav: QuartzComponent = ({ fileData }: QuartzComponentProps) => (
    <nav class="main-nav" aria-label="主导航">
      {opts.links.map(({ title, slug }) => (
        <a
          href={resolveRelative(fileData.slug!, slug as FullSlug)}
          aria-current={fileData.slug === slug ? "page" : undefined}
        >
          {title}
        </a>
      ))}
    </nav>
  )
  return MainNav
}) satisfies QuartzComponentConstructor<Options>
