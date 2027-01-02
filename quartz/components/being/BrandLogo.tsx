import { FullSlug, joinSegments, pathToRoot, resolveRelative } from "../../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { dailyLogs } from "./journal"
import { GOALS_SLUG, computeProgression, findGoalsFile, loadActivityMap } from "./metrics"

type SocialLink = {
  label: string
  href: string
  icon: "x" | "linkedin" | "mail"
}

type Options = {
  title?: string
  bio?: string
  avatar?: string
  socials?: SocialLink[]
}

const SocialIcon = ({ icon }: { icon: SocialLink["icon"] }) => {
  if (icon === "x") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    )
  }
  if (icon === "linkedin") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    )
  }
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  )
}

/**
 * Left-sidebar personal identity block: circular portrait, name, short bio,
 * and monochrome social/contact icons. Also collapses the full notes tree by
 * default on desktop so the sidebar stays calm until opened.
 */
export default ((opts: Options = {}) => {
  const title = opts.title ?? "Jarry Feng"
  const bio = opts.bio
  const avatar = opts.avatar ?? "static/avatar.jpg"
  const socials = opts.socials ?? []

  const BrandLogo: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
    const baseDir = pathToRoot(fileData.slug!)
    const goalsFile = findGoalsFile(allFiles)
    const prog = computeProgression(allFiles, dailyLogs(allFiles), goalsFile, loadActivityMap())
    const avatarSrc = joinSegments(baseDir, prog.currentTier.image ?? avatar)
    const goalsHref = resolveRelative(fileData.slug!, GOALS_SLUG as FullSlug)
    const tierTip = prog.nextTier
      ? `${prog.currentTier.roman} · ${prog.currentTier.zh}（${prog.xp} XP），距 ${prog.nextTier.roman} · ${prog.nextTier.zh} 还差 ${prog.xpToNext} XP`
      : `${prog.currentTier.roman} · ${prog.currentTier.zh}（${prog.xp} XP · 最高段位）`

    return (
      <div class="brand-logo">
        <a href={baseDir} aria-label={bio ? `${title} — ${bio}` : title}>
          <img
            class="brand-avatar is-tier-token"
            src={avatarSrc}
            alt={`${title} · ${prog.currentTier.en}`}
            width="92"
            height="92"
          />
          <span class="brand-name">{title}</span>
        </a>
        <a class="brand-tier-pill" href={goalsHref} title={tierTip}>
          <span class="brand-tier-roman">{prog.currentTier.roman}</span>
          <span class="brand-tier-label">{prog.currentTier.zh}</span>
          <span class="brand-tier-xp">{prog.xp} XP</span>
          <span class="brand-tier-bar" aria-hidden="true">
            <i style={`width: ${prog.progressPercent}%`}></i>
          </span>
        </a>
        {bio && <p class="brand-bio">{bio}</p>}
        {socials.length > 0 && (
          <div class="brand-socials" aria-label="联系方式">
            {socials.map((s) => (
              <a
                href={s.href}
                target={s.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={s.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                title={s.label}
                aria-label={s.label}
              >
                <SocialIcon icon={s.icon} />
              </a>
            ))}
          </div>
        )}
      </div>
    )
  }

  BrandLogo.afterDOMLoaded = `
document.addEventListener("nav", () => {
  const explorer = document.querySelector(".left.sidebar .explorer")
  const btn = explorer?.querySelector(".desktop-explorer")
  if (!explorer || !btn) return
  if (sessionStorage.getItem("being-explorer-open") !== "1") {
    explorer.classList.add("collapsed")
    btn.setAttribute("aria-expanded", "false")
  }
  if (!btn.dataset.beingWired) {
    btn.dataset.beingWired = "1"
    btn.addEventListener("click", () => {
      setTimeout(() => {
        const open = !explorer.classList.contains("collapsed")
        sessionStorage.setItem("being-explorer-open", open ? "1" : "0")
      }, 0)
    })
  }
})
`

  return BrandLogo
}) satisfies QuartzComponentConstructor<Options>
