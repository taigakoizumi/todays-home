# Today's Home

Display **today's schedule**, **upcoming deadlines**, **open tasks**, and **today's notes** in one clean, mobile-friendly dashboard — completely **standalone**, with **no Daily Notes or other plugins required**.

Built for both **desktop and mobile** (light & dark themes), with built-in UI support for **5 languages**: **English**, **Simplified Chinese (简体中文)**, **German (Deutsch)**, **Russian (Русский)**, and **Japanese (日本語)**.

![Today's Home dashboard](docs/screenshot.jpg)

---

## Features

- **Zero dependencies (completely standalone)**: Works out of the box in any vault — no Daily Notes plugin, Periodic Notes, Dataview, or special folder structure required.
- **Today's schedule**: Add events directly from the dashboard (time ranges like `09:00-10:30`, start times like `14:00`, all-day entries, and optional deadline flags). Highlights in-progress time ranges and dims finished ones.
- **Upcoming deadlines**: Combines deadline-flagged schedule events and tasks due within the configured window (default: 7 days), sorted chronologically with urgency badges (`Today`, `Tomorrow`, `In 3d`).
- **Open tasks**: Scans open checkboxes (`- [ ] ...`) across your entire vault (or specified folders).
  - Switch between **By note** (grouped & collapsible: `Overdue` → `With due date` → per-note) and **By due date**.
  - One-tap filter chips (`All`, `With due date`, and individual notes).
  - Direct checkbox completion that updates `- [ ]` to `- [x]` in the source note, with a 6-second **Undo** toast.
- **Today's notes**: Capture and review quick notes for today right on your dashboard (up to 2 indent levels).
- **Accidental-tap prevention**: Item text is **non-clickable** so you can scroll, select, and copy text freely on mobile and desktop. Dedicated `↗` buttons open the exact source line (`Cmd/Ctrl + click` or middle-click for a new tab).
- **Plain Markdown storage**: Events, notes, and quick tasks added from the dashboard are stored in a single plain Markdown note (`Today's Home Inbox.md` by default, created automatically) organized by date headings (`## YYYY-MM-DD`).
- **Customizable & multilingual**: Automatic or manual UI switching across **English, Simplified Chinese, German, Russian, and Japanese**, plus one-click starter presets.

---

## Quick start

1. Install and enable **Today's Home** in **Settings → Community plugins**.
2. Click the **house icon** in the ribbon (or run `Today's Home: Open home`) to automatically create and open `Today's Home.md`.
   - You can also embed the dashboard in any note using a `todays-home` code block:

````markdown
```todays-home
```
````

3. Use **Add event**, **Add note**, and **Add task** directly from the dashboard — your storage note is created automatically on first save.

---

## Storage note format

All entries added from the dashboard are stored as standard Markdown in your configured storage note (default: `Today's Home Inbox.md`), with newest dates at the top:

```markdown
## 2026-12-08

### Schedule
- All day Launch review
- 09:00-10:30 Team standup
- 14:00 Submit report (deadline)

### Notes
- Follow up on design feedback

### Tasks
- [ ] Prepare slides 📅 2026-12-10
```

You can also edit this note directly in Markdown anytime, and open tasks from any other note in your vault are aggregated automatically.

### Task due dates

Recognized automatically inside any open task across your vault:

- `📅 YYYY-MM-DD` (used by the quick-add modal)
- `[due:: YYYY-MM-DD]`
- `due: YYYY-MM-DD`
- Localized labels: `截止: YYYY-MM-DD`, `Frist: YYYY-MM-DD`, `срок: YYYY-MM-DD`, `期限: YYYY-MM-DD` / `期限：YYYY-MM-DD`

### Excluding a checklist section

Place the ignore comment directly under a heading to exclude checklists under that heading (including subheadings) from both Open tasks and Deadlines:

```markdown
## Release checklist template
<!-- todays-home-ignore -->
- [ ] Items under this heading will not appear in Today's Home
```

---

## Commands

| Command | Action |
| :--- | :--- |
| `Today's Home: Open home` | Open (or create) the home note in Reading view |
| `Today's Home: Add event` | Add a timed, all-day, or deadline event for any date |
| `Today's Home: Add note` | Add a quick note under today's section |
| `Today's Home: Add task` | Add a task (with optional due date) under today's section |

---

## Settings overview

- **Display language**: `Auto` (follows app language), `English`, `简体中文`, `Deutsch`, `Русский`, or `日本語`
- **Language presets**: One-click starter templates for all 5 supported languages
- **Dashboard & storage**: Home note path, storage note path, and heading names (`Schedule`, `Notes`, `Tasks`)
- **Tasks & deadlines**: Scan entire vault or specified folders, excluded folders, deadline window (1–90 days), schedule deadline keywords, section ignore comment

---

## Support development

Today's Home is free and open source under the MIT License. If it helps your daily workflow, you can support ongoing development here:

- [Buy Me a Coffee](https://buymeacoffee.com/taigakoizumi)

---

## 日本語概要

**Today's Home** は、**他のプラグイン（Daily Notes 等）に一切依存せず単体で完結する**、PC・モバイル両対応のダッシュボードプラグインです。

- **今日の予定・締切・未完了タスク・今日のメモ**を1画面に集約し、ダッシュボードから直接「予定を追加」「メモを追加」「タスクを追加」できます。
- 追加した予定・メモ・タスクは1つの標準Markdownノート（デフォルト `Today's Home Inbox.md`、日本語プリセット時は `今日のホーム記録.md`）に日付見出し（`## YYYY-MM-DD`）ごとへ自動保存されます。Vault内の他ノートにある未完了タスク（`- [ ]`）も自動で集計されます。
- 本文は誤タップ防止のため非リンク設計になっており、右端の `↗` ボタンから元ノートの該当行へ移動できます。

---

## License

[MIT](LICENSE)
