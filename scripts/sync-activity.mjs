#!/usr/bin/env node
/**
 * Sync automatic habit signals into content/data/activity.json:
 *   1. `writing`: Obsidian Vault `040 输出/` markdown notes modified in the last 30 days
 *      whose non-frontmatter body has >= 300 CJK chars or words.
 *   2. `build`: Commits in tracked GitHub engineering repos over the last 30 days:
 *      - `pkm365/ai-foundry`: all commits count
 *      - `pkm365/my-digital-garden` (feat/personal-site-v1): only code/config commits count
 *        (commits touching only `content/` or authored by Quartz Syncer are excluded).
 *
 * Usage:
 *   node scripts/sync-activity.mjs          # update content/data/activity.json locally
 *   node scripts/sync-activity.mjs --push   # update, commit, and push to feat/personal-site-v1
 */
import fs from "fs"
import path from "path"
import { execFileSync, execSync } from "child_process"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_DIR = path.resolve(__dirname, "..")
const ACTIVITY_FILE = path.join(REPO_DIR, "content", "data", "activity.json")
const VAULT_WRITING_DIR = process.env.OBSIDIAN_WRITING_DIR || "/Users/amanda/Vault/PKM365/040 输出"
const MIN_WRITING_UNITS = Number(process.env.MIN_WRITING_UNITS || "300")
const WINDOW_DAYS = 30
const SHOULD_PUSH = process.argv.includes("--push")

const BUILD_REPOS = [
  { repo: "pkm365/ai-foundry", mode: "all" },
  { repo: "pkm365/my-digital-garden", branch: "feat/personal-site-v1", mode: "code-only" },
]

function localIsoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function loadExisting() {
  try {
    if (fs.existsSync(ACTIVITY_FILE)) {
      return JSON.parse(fs.readFileSync(ACTIVITY_FILE, "utf8"))
    }
  } catch (err) {
    console.warn("Warning: failed to read existing activity.json:", err.message)
  }
  return {}
}

/** Count meaningful writing units (Chinese characters + Latin words) excluding YAML frontmatter. */
function countWritingUnits(md) {
  const stripped = md.replace(/^---[\s\S]*?---\s*/, "").replace(/```[\s\S]*?```/g, "")
  const cjk = (stripped.match(/[\u4e00-\u9fff]/g) || []).length
  const words = (stripped.replace(/[\u4e00-\u9fff]/g, " ").match(/[A-Za-z0-9_]+/g) || []).length
  return cjk + words
}

/** 1. Scan Obsidian writing folder for recent notes modified within WINDOW_DAYS. */
function collectObsidianWriting() {
  const totalsByDate = {}
  if (!fs.existsSync(VAULT_WRITING_DIR)) {
    console.warn("Obsidian writing dir not found:", VAULT_WRITING_DIR)
    return totalsByDate
  }
  const cutoffMs = Date.now() - WINDOW_DAYS * 86_400_000

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
      } else if (
        entry.isFile() &&
        entry.name.endsWith(".md") &&
        !entry.name.endsWith(".excalidraw.md")
      ) {
        const stat = fs.statSync(full)
        if (stat.mtimeMs < cutoffMs) continue
        const iso = localIsoDate(stat.mtime)
        const units = countWritingUnits(fs.readFileSync(full, "utf8"))
        totalsByDate[iso] = (totalsByDate[iso] || 0) + units
      }
    }
  }

  walk(VAULT_WRITING_DIR)
  return totalsByDate
}

function ghJson(endpoint) {
  const raw = execFileSync("gh", ["api", endpoint], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  })
  return JSON.parse(raw)
}

/** Check whether a commit in a code-only repo modified any non-content engineering file. */
function isCodeCommit(repo, commitSummary) {
  const authorName = commitSummary?.commit?.author?.name || ""
  const message = commitSummary?.commit?.message || ""
  if (/quartz syncer/i.test(authorName) || /sync daily writing/i.test(message)) return false
  try {
    const detail = ghJson(`repos/${repo}/commits/${commitSummary.sha}`)
    const files = detail.files || []
    return files.some((f) => f.filename && !f.filename.startsWith("content/"))
  } catch {
    return false
  }
}

/** 2. Collect build commits from configured GitHub repos within WINDOW_DAYS. */
function collectGitHubBuild() {
  const commitsByDate = {}
  const sinceIso = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString()

  for (const cfg of BUILD_REPOS) {
    try {
      const qs = new URLSearchParams({ since: sinceIso, per_page: "100" })
      if (cfg.branch) qs.set("sha", cfg.branch)
      const commits = ghJson(`repos/${cfg.repo}/commits?${qs.toString()}`)
      let counted = 0
      for (const c of commits) {
        const rawDate = c?.commit?.author?.date || c?.commit?.committer?.date
        if (!rawDate) continue
        if (cfg.mode === "code-only" && !isCodeCommit(cfg.repo, c)) continue
        const iso = localIsoDate(new Date(rawDate))
        commitsByDate[iso] = (commitsByDate[iso] || 0) + 1
        counted++
      }
      console.log(`GitHub (${cfg.repo}, ${cfg.mode}): ${counted} engineering commits in last ${WINDOW_DAYS}d`)
    } catch (err) {
      console.warn(`Warning: failed to query ${cfg.repo}:`, err.message)
    }
  }
  return commitsByDate
}

function main() {
  const activity = loadExisting()
  const cutoffIso = localIsoDate(new Date(Date.now() - WINDOW_DAYS * 86_400_000))

  // Refresh recent window build/writing flags cleanly while preserving older history & exercise flags
  for (const date of Object.keys(activity)) {
    if (date >= cutoffIso) {
      delete activity[date].build
      delete activity[date].githubCommits
      delete activity[date].writing
      delete activity[date].writingWords
      if (Object.keys(activity[date]).length === 0) delete activity[date]
    }
  }

  const writingByDate = collectObsidianWriting()
  const githubByDate = collectGitHubBuild()

  const allDates = new Set([...Object.keys(writingByDate), ...Object.keys(githubByDate)])
  for (const date of allDates) {
    const cur = activity[date] || {}
    if (writingByDate[date] >= MIN_WRITING_UNITS) {
      cur.writing = true
      cur.writingWords = writingByDate[date]
    }
    if (githubByDate[date] > 0) {
      cur.build = true
      cur.githubCommits = githubByDate[date]
    }
    if (Object.keys(cur).length > 0) {
      activity[date] = cur
    }
  }

  const sorted = Object.fromEntries(
    Object.keys(activity)
      .sort()
      .map((k) => [k, activity[k]]),
  )

  fs.mkdirSync(path.dirname(ACTIVITY_FILE), { recursive: true })
  const nextJson = JSON.stringify(sorted, null, 2) + "\n"
  const prevJson = fs.existsSync(ACTIVITY_FILE) ? fs.readFileSync(ACTIVITY_FILE, "utf8") : ""

  if (nextJson === prevJson) {
    console.log("No activity changes detected.")
    return
  }

  fs.writeFileSync(ACTIVITY_FILE, nextJson, "utf8")
  console.log("Updated:", ACTIVITY_FILE)

  if (SHOULD_PUSH) {
    execSync(`git -C "${REPO_DIR}" pull --rebase origin feat/personal-site-v1`, { stdio: "inherit" })
    execSync(`git -C "${REPO_DIR}" add content/data/activity.json`, { stdio: "inherit" })
    execSync(
      `git -C "${REPO_DIR}" commit -m "chore: sync daily writing and GitHub build activity"`,
      { stdio: "inherit" },
    )
    execSync(`git -C "${REPO_DIR}" push origin HEAD:feat/personal-site-v1`, { stdio: "inherit" })
  }
}

main()
