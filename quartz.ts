import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { RepeatedTitle } from "./quartz/plugins/transformers/repeatedTitle"
import BrandLogo from "./quartz/components/being/BrandLogo"
import GoalsDashboard from "./quartz/components/being/GoalsDashboard"
import JournalHome from "./quartz/components/being/JournalHome"
import LinksPanel from "./quartz/components/being/LinksPanel"
import LogPager from "./quartz/components/being/LogPager"
import MainNav from "./quartz/components/being/MainNav"
import MiniCalendar from "./quartz/components/being/MiniCalendar"
import NoteHeader from "./quartz/components/being/NoteHeader"

const config = await loadQuartzConfig()

// Before the table of contents, so a dropped heading isn't listed there either.
const transformers = config.plugins.transformers
const toc = transformers.findIndex((t) => t.name === "TableOfContents")
transformers.splice(toc === -1 ? transformers.length : toc, 0, RepeatedTitle())

// Render Excalidraw drawings inside the standard three-column layout (left nav + canvas + right sidebar).
const excalidrawPageType = config.plugins.pageTypes?.find(
  (pt) => pt.frame === "excalidraw" || pt.layout === "excalidraw",
)
if (excalidrawPageType) {
  excalidrawPageType.frame = "default"
  excalidrawPageType.layout = "default"
}

// The layout from quartz.config.yaml, plus this site's own components.
const { defaults, byPageType } = await loadQuartzLayout()
const links = [
  { title: "首页", slug: "index" },
  { title: "蓝图", slug: "becoming/blueprint.excalidraw" },
  { title: "仪表盘", slug: "becoming/goals" },
  { title: "每日日记", slug: "becoming/daily-log.base" },
  { title: "实验", slug: "becoming/experiments.base" },
]
const columnGroups = [
  {
    heading: "专栏",
    links: [
      { title: "工厂里的思考", slug: "columns/factory" },
      { title: "拆解数字化", slug: "columns/digitalization" },
      { title: "AI 进工厂", slug: "columns/ai-factory" },
      { title: "可嘉看世界", slug: "columns/world" },
    ],
  },
]
const brand = BrandLogo({
  title: "Jarry Feng",
  bio: "制造业的下一种工作方式。20 年实践，用五年记录精益、数字化与 AI 如何重新设计事业与日常。",
  socials: [
    { label: "X (Twitter)", href: "https://x.com/jarryfeng1", icon: "x" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/kejia-feng-a2b66579/", icon: "linkedin" },
    { label: "Email", href: "mailto:jarry.feng@gmail.com", icon: "mail" },
  ],
})
const nav = MainNav({ links, groups: columnGroups })
const titles = {
  ...Object.fromEntries(links.map(({ slug, title }) => [slug, title])),
  ...Object.fromEntries(columnGroups.flatMap((g) => g.links).map(({ slug, title }) => [slug, title])),
  "becoming/我的2027手绘地图.excalidraw": "手绘地图",
  about: "关于我",
}

type Components = typeof defaults.left
const withNav = ([, ...rest]: NonNullable<Components>) => [brand, nav, ...rest]

// Page types with their own left sidebar (folders, tags) don't inherit the default one.
const ownSidebars = Object.entries(byPageType).filter(([, slots]) => slots.left?.length)

export default config
export const layout = await loadQuartzLayout({
  defaults: {
    beforeBody: [
      JournalHome(),
      NoteHeader({ titles }),
      ...(defaults.beforeBody ?? []),
    ],
    left: withNav(defaults.left ?? []),
    right: [MiniCalendar(), ...(defaults.right ?? []), LinksPanel()],
    afterBody: [GoalsDashboard(), LogPager(), ...(defaults.afterBody ?? [])],
  },
  byPageType: Object.fromEntries(
    ownSidebars.map(([type, slots]) => [
      type,
      {
        left: withNav(slots.left!),
        right: [MiniCalendar(), ...(defaults.right ?? []), LinksPanel()],
      },
    ]),
  ),
})
