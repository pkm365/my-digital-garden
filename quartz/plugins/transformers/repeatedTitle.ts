import { Root } from "mdast"
import { toString } from "mdast-util-to-string"
import { QuartzTransformerPlugin } from "../types"

/**
 * Notes written in Obsidian often open with a heading that repeats their title, which the page
 * header already shows. Drop that heading from the page (and so from its table of contents).
 */
export const RepeatedTitle: QuartzTransformerPlugin = () => ({
  name: "RepeatedTitle",
  markdownPlugins: () => [
    () => (tree: Root, file) => {
      const title = file.data.frontmatter?.title?.trim()
      const at = tree.children.findIndex((node) => node.type === "heading")
      const heading = tree.children[at]
      if (title && heading?.type === "heading" && heading.depth === 1) {
        if (toString(heading).trim() === title) tree.children.splice(at, 1)
      }
    },
  ],
})
