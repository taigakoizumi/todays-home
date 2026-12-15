# Todays Home

See your next priorities, find time to work and track replies alongside your schedule, deadlines, open tasks and notes. Todays Home runs locally in Obsidian and works without Daily Notes or any other plugin.

Built for both **desktop and mobile** (light & dark themes), with built-in UI support for **5 languages**: **English**, **Simplified Chinese (简体中文)**, **German (Deutsch)**, **Russian (Русский)**, and **Japanese (日本語)**.

![Todays Home dashboard](docs/screenshot.png)

---

## Features

- **Zero dependencies (completely standalone)**: Works out of the box in any vault — no Daily Notes plugin, Periodic Notes, Dataview, or special folder structure required.
- **Daily brief** shows up to three priorities and three gaps in your schedule. Open the source of a priority or select a time range to start an event.
- **Follow-ups** keep tasks you’re waiting on and tasks you’ve delegated separate from your own priorities. A **Follow up now** counter takes you to outstanding reminders.
- **Date navigation**: Step smoothly between previous and next days (`‹` / `›`) with a one-tap **Today** button to return. Schedule and notes reflect the selected date (and quick capture targets that date), while deadlines and open tasks stay anchored to today.
- **Smart daily schedule**: Add events directly from the dashboard with an explicit **All day** toggle, time ranges (`09:00-10:30`, including overnight ranges like `23:00-01:00`), start times (`14:00`), and optional deadline flags. Automatically sorts all-day events first followed by chronological time order (configurable), highlights **Now** or **Next**, and dims finished events.
- **Upcoming deadlines**: Combines deadline-flagged schedule events and tasks due within the configured window (default: 7 days), sorted chronologically with urgency badges (`Today`, `Tomorrow`, `In 3d`).
- **Open tasks with instant search & filters**: Scans open checkboxes (`- [ ] ...`) across your entire vault (or specified folders).
  - Live multi-term search across task text, note name, heading, and due date (with a quick clear button).
  - One-tap filter chips (`All`, `Overdue`, `Due today`, `With due date`, and individual notes), plus clicking the header `Overdue` stat pill jumps straight to overdue items.
  - Switch between **By note** (grouped & collapsible: `Overdue` → `With due date` → per-note) and **By due date** — both layout mode and collapsed groups are remembered across sessions.
  - Direct checkbox completion that updates `- [ ]` to `- [x]` in the source note (with a 6-second **Undo** toast and external-edit conflict guard) and displays a **Done** pill count for the viewed date in your inbox note.
- **Quick notes**: Capture and review dated notes right on your dashboard (up to 2 indent levels).
- **Live open-editor sync**: Reads directly from open Markdown source/Live Preview editors so dashboard captures and edits appear immediately without waiting for delayed disk writes.
- **Accidental-tap prevention**: Item text is **non-clickable** so you can scroll, select, and copy text freely on mobile and desktop. Dedicated `↗` buttons open the exact source line (`Cmd/Ctrl + click` or middle-click for a new tab).
- **Plain Markdown storage**: Events, notes, and quick tasks added from the dashboard are stored in a single plain Markdown note (`Todays Home Inbox.md` by default, created automatically) organized by date headings (`## YYYY-MM-DD`).
- **Customizable & multilingual**: Automatic (via Obsidian's `getLanguage()` API) or manual UI switching across **English, Simplified Chinese, German, Russian, and Japanese**, plus one-click starter presets.

---

## Quick start

1. Install and enable **Todays Home** in **Settings → Community plugins**.
2. Click the **house icon** in the ribbon (or run `Todays Home: Open home`) to automatically create and open `Todays Home.md`.
   - You can also embed the dashboard in any note using a `todays-home` code block:

````markdown
```todays-home
```
````

3. Use **Add event**, **Add note**, **Add task** or **Log decision**. The first save creates your storage note.

## Planning your day

The **Daily brief** starts with deadline events for the day, then your overdue and due tasks, undated tasks in today's inbox and upcoming tasks within the next seven days or your shorter deadline window. **Mine** includes tasks without a waiting or delegated marker. On a future date, the preview shows only priorities for that date. Past dates hide the brief.

**Time to focus** uses the timed events in your storage note. Select a gap to open the event form with the date and times filled in. Adjust the times or cancel before saving.

- The default working day is `09:00-18:00`. Each event gets 15 minutes on either side. A gap must last at least 45 minutes. Adjust all three values or hide the brief in settings.
- Overlapping and overnight events block time. An event with only a start time takes 30 minutes. All-day entries and deadlines with only a start time leave the day open. Check all-day commitments before booking a gap.
- Suggestions for today start at the next quarter hour or later. The dashboard reads only your local notes and makes no external calendar requests.

### Following up

Choose **Waiting** or **Delegated** in **Add task** and optionally set a follow-up date. You can also use plain Markdown.

```markdown
- [ ] Confirm attendance #waiting (follow-up: 2026-12-15)
- [ ] Order coffee #delegated 📅 2026-12-18
```

**Follow up now** shows open tasks with a follow-up date of today or earlier. A follow-up date alone creates no deadline. Tasks with a separate due date still appear in deadline views. The **Through Sunday** filter uses due dates from today through the end of this week. Filters appear when matching tasks exist.

The parser also recognizes `#返信待ち`, `#承認待ち`, `#他担当` and `follow-up: YYYY-MM-DD` in Waiting On checkboxes. A follow-up date implies **Waiting** unless the task is delegated.

### From notes to actions

- Use the list-plus button beside a note to review the title, due date and responsibility before saving a task for the selected day. The original note stays in place. The plugin checks for an identical open task in the inbox before adding a copy.
- **Log decision** saves a decision and its reason together under the selected day's notes. Search your vault for `#decision` to find earlier decisions.

---

## Storage note format

All entries added from the dashboard are stored as standard Markdown in your configured storage note (default: `Todays Home Inbox.md`), with newest dates at the top:

```markdown
## 2026-12-10

### Schedule
- All day Release prep
- 09:30-10:30 Design sync
- 13:00-13:45 Sprint review
- 14:00 Submit release notes (deadline)

### Notes
- Follow up on design feedback

### Tasks
- [ ] Prepare slides 📅 2026-12-11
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
- [ ] Items under this heading will not appear in Todays Home
```

---

## Commands

| Command | Action |
| :--- | :--- |
| `Todays Home: Open home` | Open (or create) the home note in Reading view |
| `Todays Home: Add event` | Add a timed, all-day, or deadline event for any date |
| `Todays Home: Add note` | Add a quick note under today's section |
| `Todays Home: Add task` | Add a task (with optional due date) under today's section |
| `Todays Home: Log decision` | Record a decision and the reason in today’s notes |
| `Todays Home: Open inbox note` | Open (or create) the storage note directly at today's section |

---

## Settings overview

- **Display language**: `Auto` (follows app language), `English`, `简体中文`, `Deutsch`, `Русский`, or `日本語`
- **Language presets**: One-click starter templates for all 5 supported languages
- **Dashboard & storage**: Home note path, storage note path, and heading names (`Schedule`, `Notes`, `Tasks`)
- **Tasks & deadlines**: Scan entire vault or specified folders, excluded folders, deadline window (1–90 days), schedule deadline keywords, section ignore comment
- **Daily brief** controls visibility, working hours, minimum gap and buffer time
- **Display**: Sort schedule by time, show/hide footer hint

---

## What's new in 1.2.0

- Plan your day from a short list of priorities and editable time slots.
- Filter by responsibility, follow-up date or deadlines through Sunday.
- Turn a note into a task after review and record decisions with their reasons.
- Keep your existing inbox, headings, filters and display preferences. No migration is required.

## What's new in 1.1.0

- Added **date navigation** (`‹` / `›` and **Today** return button) so you can browse and capture schedule/notes for any date while keeping deadlines anchored to today.
- Added **chronological schedule sorting** (with a toggle in Settings), **Next** indicator for the upcoming event, overnight range support (`23:00-01:00`), and the wired **All day** toggle in the Add event modal.
- Added **live task search** (multi-term AND filter without dropping focus), **`Overdue` / `Due today` quick chips** (and jumping directly to `Overdue` from the header badge), a **Done** pill showing completed tasks for the viewed date, **persisted view state** (`By note` / `By due date` and collapsed groups), and the **`Open inbox note`** command.
- Hardened edge cases: immediate live-editor reads for open source notes, ignoring non-Markdown vault events, preserving brackets outside `[due:: YYYY-MM-DD]` and skipping invalid dates, keeping content when leading `---` frontmatter is unclosed, normalizing multi-line pasted input, and falling back to the first configured custom deadline keyword.
- Updated `docs/screenshot.png` to reflect the `Todays Home` v1.1.0 layout.

---

## Support development

Todays Home is free and open source under the MIT License. If it helps your daily workflow, you can support ongoing development here:

- [Buy Me a Coffee](https://buymeacoffee.com/taigakoizumi)

---

## 日本語概要

**Todays Home** は、**他のプラグイン（Daily Notes 等）に一切依存せず単体で完結する**、PC・モバイル両対応のダッシュボードプラグインです。

- **今日の要点**に、当日の締切と自分のタスクから優先項目を最大3件表示します。作業時間の候補を押すと、その時間帯を入力した予定の追加画面が開きます。初期設定は作業時間帯が `09:00-18:00`、予定前後の余裕が各15分、最短の候補が45分です。
- **今週中・自分の担当・返信待ち・他担当・要再確認**で絞り込めます。再確認日を迎えたタスクには「要再確認」が付きます。`#返信待ち`、`#承認待ち`、`#他担当`、`follow-up: YYYY-MM-DD` にも対応します。
- メモ右端のボタンから内容を確認してタスクを作成できます。元のメモは残ります。「決定を記録」では、決めたことと理由をその日のメモに `#decision` 付きで保存します。
- **日付切替・予定・締切・未完了タスク・メモ**を1画面に集約し、ダッシュボードから直接「予定を追加（終日トグル・締切フラグ対応）」「メモを追加」「タスクを追加」できます。
- 予定は終日優先＋時刻順で自動整列（設定でオフ可能）し、`進行中` / `次` / `締切` バッジを表示します。タスク欄ではリアルタイム検索、`期限切れ` / `今日期限` チップ、表示順・折りたたみ状態の自動保存、完了数の表示に対応しています。
- 追加した予定・メモ・タスクは1つの標準Markdownノート（デフォルト `Todays Home Inbox.md`、日本語プリセット時は `今日のホーム記録.md`）に日付見出し（`## YYYY-MM-DD`）ごとへ自動保存されます。Vault内の他ノートにある未完了タスク（`- [ ]`）も自動で集計されます。
- 本文は誤タップ防止のため非リンク設計になっており、右端の `↗` ボタンから元ノートの該当行へ移動できます。

---

## Development

Run `node --test tests/dashboard.test.cjs` from the repository root. The tests use the Node.js standard library and an in-memory vault.

## License

[MIT](LICENSE)
