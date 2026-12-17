# Todays Home

See what's due today, find a free slot between meetings, and check off tasks from across your vault. No Daily Notes setup required.

Built for **desktop and mobile** (light & dark themes), with built-in UI support for **5 languages**: **English**, **Simplified Chinese (简体中文)**, **German (Deutsch)**, **Russian (Русский)**, and **Japanese (日本語)**.

![Morning planning workflow in Todays Home](docs/demo.gif)

**What happens in the walkthrough above (fixed morning demo at 09:30):**
1. **Open home** — Click the **house icon** in the ribbon or run `Todays Home: Open home`. `Finish proposal` from a separate note (`Proposal.md`) appears automatically at the top of **Daily brief**.
2. **Pick a free slot** — Click `10:15–10:45` under **Time to focus** (the gap between the 10:00-ending standup and the 11:00 client sync) to open **Add event** with the date and time pre-filled.
3. **Save your work block** — Enter `Finish proposal` and click **Save**. It is added straight into **Today's schedule**.
4. **Check off when done** — After the focus block, tick the checkbox on the dashboard. The `- [ ]` checkbox in `Proposal.md` updates to `- [x]` automatically, with a 6-second **Undo** toast.

---

## Try it yourself

### 1. Open Todays Home

1. Install and enable **Todays Home** in **Settings → Community plugins**.
2. Click the **house icon** in the left ribbon, or run **`Todays Home: Open home`** from the Command Palette to create and open `Todays Home.md`.
   - You can also embed the dashboard in any note using a `todays-home` code block:

````markdown
```todays-home
```
````

### 2. Try the built-in interactive sample (no files modified)

Want to test the morning workflow in 30 seconds without creating or editing any real notes?

- Click **Try sample** on the initial empty dashboard, or run **`Todays Home: Try sample`** from the Command Palette.
- Todays Home generates a sample day anchored to **today's date** in memory (never mixed with your real vault).
- A persistent **Showing sample** / **Exit** bar stays at the top of the view. Booking a focus slot, adding entries, completing tasks, undoing, and previewing source Markdown (`↗`) all run in memory and are discarded as soon as you click **Exit**.

### 3. Try with real Markdown notes in a test vault

To verify real file updates and source-note sync in a test vault, create these two notes and replace **`2026-12-17`** with **today's date** (`YYYY-MM-DD`, e.g. `2026-12-17`):

**`Todays Home Inbox.md`** (2 scheduled meetings)

```markdown
## 2026-12-17

### Schedule
- 09:00-10:00 Team standup
- 11:00-12:00 Client sync
```

**`Proposal.md`** (1 task due today + 1 waiting-on task)

```markdown
## Launch plan

- [ ] Finish proposal 📅 2026-12-17
- [ ] Confirm budget numbers #waiting (follow-up: 2026-12-17)
```

**What you should see when you open `Todays Home.md`:**
- **Daily brief** surfaces `Finish proposal` (`Today`) as your top priority — while keeping the `#waiting` task out of your personal priorities.
- **Today's schedule** lists `09:00–10:00 Team standup` and `11:00–12:00 Client sync`.
- **Time to focus** shows open slots within your working hours (`09:00-18:00` by default). With default `45 min` minimum gap and `15 min` buffer, an afternoon slot (`12:15–18:00`) appears; set **Minimum gap** to `30` in Settings (or **Buffer** to `0`) to also surface the `10:15–10:45` slot between the two morning meetings. *(Tip: if you test after 18:00, tap `›` to preview tomorrow's focus slots.)*
- **Follow up now `1`** appears in the header pills and task filters for `Confirm budget numbers`.
- Checking off `Finish proposal` on the dashboard updates `- [ ]` to `- [x]` directly inside `Proposal.md` (with a 6-second **Undo** toast).

---

## Desktop & mobile screenshots

### Desktop overview

![Todays Home desktop dashboard](docs/screenshot.png)

Full morning dashboard on desktop: date navigation, summary jump pills, **Daily brief** with priorities and clickable **Time to focus** slots, live **Today's schedule** (`Now` highlight), **Deadlines**, searchable/filterable **Open tasks** (`Mine`, `Waiting`, `Follow up now`), and **Today's notes**.

### Source-note sync

![Todays Home synced with source Markdown notes](docs/source-sync.png)

Checking off `Finish proposal` on the dashboard updates `- [ ]` to `- [x]` in `Proposal.md` (with a 6-second **Undo** toast), while booking `10:15–10:45` writes directly to `Todays Home Inbox.md` as plain Markdown.

### Mobile layout

![Todays Home mobile layout](docs/mobile.png)

Compact mobile layout with a 2×2 quick-capture grid, tap-friendly checkboxes, non-clickable item text to prevent accidental taps while scrolling, and dedicated `↗` buttons to open source lines.

---

## Features & detailed settings

### Core features

- **Zero dependencies (completely standalone)**: Works out of the box in any vault — no Daily Notes plugin, Periodic Notes, Dataview, or special folder structure required.
- **Daily brief**: Shows up to three personal priorities and three available focus slots. Open the source of a priority or select a time range to open **Add event** pre-filled.
- **Follow-ups**: Keep `#waiting` and `#delegated` tasks separate from your own priorities. A **Follow up now** counter jumps straight to items whose follow-up date has arrived.
- **Date navigation**: Step smoothly between previous and next days (`‹` / `›`) with a one-tap **Today** button. Schedule and notes reflect the selected date (and quick capture targets that date), while deadlines and open tasks stay anchored to today.
- **Smart daily schedule**: Add events directly from the dashboard with an explicit **All day** toggle, time ranges (`09:00-10:30`, including overnight ranges like `23:00-01:00`), start times (`14:00`), and optional deadline flags. Automatically sorts all-day events first followed by chronological order (configurable), highlights **Now** or **Next**, and dims finished events.
- **Upcoming deadlines**: Combines deadline-flagged schedule events and tasks due within the configured window (default: 7 days), sorted chronologically with urgency badges (`Today`, `Tomorrow`, `In 3d`).
- **Open tasks with instant search & filters**: Scans open checkboxes (`- [ ] ...`) across your entire vault (or specified folders).
  - Live multi-term search across task text, note name, heading, and due date (with a quick clear button).
  - One-tap filter chips (`All`, `Overdue`, `Due today`, `Through Sunday`, `With due date`, `Mine`, `Waiting`, `Delegated`, `Follow up now`, and individual notes).
  - Switch between **By note** (grouped & collapsible) and **By due date** — both layout mode and collapsed groups are remembered across sessions.
  - Direct checkbox completion updates `- [ ]` to `- [x]` in the source note (with a 6-second **Undo** toast and external-edit conflict guard) and displays a **Done** pill count for the viewed date.
- **Quick notes & decisions**: Capture dated notes (up to 2 indent levels), promote a note into a task with review (keeping the original note), and log decisions with their reasons under `#decision`.
- **Live open-editor sync**: Reads directly from open Markdown source/Live Preview editors so edits appear immediately without waiting for delayed disk writes.
- **Accidental-tap prevention**: Item text is non-clickable so you can scroll, select, and copy text freely on mobile and desktop. Dedicated `↗` buttons open the exact source line (`Cmd/Ctrl + click` or middle-click for a new tab).
- **Plain Markdown storage**: Everything captured from the dashboard is stored in a single plain Markdown note (`Todays Home Inbox.md` by default, created automatically) organized by date headings (`## YYYY-MM-DD`).

### Planning your day

The **Daily brief** starts with deadline events for the day, then your overdue and due tasks, undated tasks in today's inbox, and upcoming tasks within the next seven days (or your shorter deadline window). **Mine** includes tasks without a waiting or delegated marker. On a future date, the preview shows only priorities for that date; past dates hide the brief.

**Time to focus** calculates gaps from the timed events in your storage note. Select a gap to open the event form with the date and times filled in.

- Default working day: `09:00-18:00`, with a `15`-minute buffer before and after each event and a `45`-minute minimum gap. Adjust all three values or hide the brief in Settings.
- Overlapping and overnight events block time. An event with only a start time reserves 30 minutes. All-day entries and deadlines with only a start time leave the day open.
- Suggestions for today start at the next quarter hour or later. The dashboard reads only your local notes and makes no external network requests.

### Following up

Choose **Waiting** or **Delegated** in **Add task** and optionally set a follow-up date, or write plain Markdown:

```markdown
- [ ] Confirm attendance #waiting (follow-up: 2026-12-17)
- [ ] Order coffee #delegated 📅 2026-12-18
```

**Follow up now** shows open tasks with a follow-up date of today or earlier. A follow-up date alone does not create a deadline; tasks with a separate due date still appear in deadline views. The parser also recognizes `#返信待ち`, `#承認待ち`, `#他担当`, and `follow-up: YYYY-MM-DD` in Waiting On checkboxes.

### From notes to actions

- Use the list-plus button beside a note to review the title, due date, and responsibility before saving a task for the selected day. The original note stays in place, and duplicate open tasks in the inbox are prevented.
- **Log decision** saves a decision and its reason together under the selected day's notes. Search your vault for `#decision` to find earlier decisions.

### Storage note format

All entries added from the dashboard are stored as standard Markdown in your configured storage note (default: `Todays Home Inbox.md`), with newest dates at the top:

```markdown
## 2026-12-17

### Schedule
- 09:00-10:00 Team standup
- 10:15-10:45 Finish proposal
- 11:00-12:00 Client sync

### Notes
- Share revised timeline after the client sync

### Tasks
- [ ] Send meeting notes 📅 2026-12-18
```

#### Task due dates

Recognized automatically inside any open task across your vault:

- `📅 YYYY-MM-DD` (used by the quick-add modal)
- `[due:: YYYY-MM-DD]`
- `due: YYYY-MM-DD`
- Localized labels: `截止: YYYY-MM-DD`, `Frist: YYYY-MM-DD`, `срок: YYYY-MM-DD`, `期限: YYYY-MM-DD` / `期限：YYYY-MM-DD`

#### Excluding a checklist section

Place the ignore comment directly under a heading to exclude checklists under that heading (including subheadings) from both Open tasks and Deadlines:

```markdown
## Release checklist template
<!-- todays-home-ignore -->
- [ ] Items under this heading will not appear in Todays Home
```

### Commands

| Command | Action |
| :--- | :--- |
| `Todays Home: Open home` | Open (or create) the home note in Reading view |
| `Todays Home: Try sample` | Open an interactive, in-memory sample day without modifying your vault |
| `Todays Home: Add event` | Add a timed, all-day, or deadline event for any date |
| `Todays Home: Add note` | Add a quick note under today's section |
| `Todays Home: Add task` | Add a task (with optional due date, responsibility, and follow-up date) |
| `Todays Home: Log decision` | Record a decision and its reason in today's notes |
| `Todays Home: Open inbox note` | Open (or create) the storage note directly at today's section |

### Settings overview

- **Display language**: `Auto` (follows app language via `getLanguage()`), `English`, `简体中文`, `Deutsch`, `Русский`, or `日本語`
- **Language presets**: One-click starter templates for note paths and headings in all 5 supported languages
- **Dashboard & storage**: Home note path, storage note path, and heading names (`Schedule`, `Notes`, `Tasks`)
- **Tasks & deadlines**: Scan entire vault or specified folders, excluded folders, deadline window (1–90 days), schedule deadline keywords, section ignore comment
- **Daily brief**: Show/hide brief, working hours (`09:00-18:00`), minimum gap (minutes), buffer around events (minutes)
- **Display**: Sort schedule by time, show/hide footer hint

---

## Changelog

### 1.3.0

- Added built-in **Try sample** interactive demo mode accessible from the initial empty dashboard and the `Todays Home: Try sample` command.
- Demo mode generates a today-anchored sample day in memory across all 5 languages, keeps a persistent **Showing sample** / **Exit** bar visible, supports in-memory event booking, task completion, Undo, and read-only source Markdown preview (`↗`), and discards all changes on exit without touching real notes or settings.
- Updated README with a 20-second morning workflow GIF, step-by-step walkthrough, test-vault Markdown sample, and desktop / source-sync / mobile screenshots.

### 1.2.0

- Added **Daily brief** with up to 3 priorities and clickable **Time to focus** slots.
- Added responsibility & follow-up filtering (`Mine`, `Waiting`, `Delegated`, `Follow up now`, `Through Sunday`).
- Added note-to-task promotion and **Log decision** capture.

### 1.1.0

- Added date navigation (`‹` / `›` and **Today**), chronological schedule sorting, **Next** highlight, overnight range support, live task search, quick filter chips, **Done** count pill, persisted view state, live open-editor reads, and `Open inbox note`.

---

## Support development

Todays Home is free and open source under the MIT License. If it helps your daily workflow, you can support ongoing development here:

- [Buy Me a Coffee](https://buymeacoffee.com/taigakoizumi)

---

## 日本語概要

今日が締切のタスクを確認し、会議の合間に作業時間を確保。ホームで完了すると、元のノートにも反映されます。

Daily Notes などの他プラグインに依存せず単体で動作し、PC・モバイル両対応、5言語（英語・簡体字中国語・ドイツ語・ロシア語・日本語）に対応しています。

### はじめ方と体験方法

1. リボンの**家のアイコン**をクリックするか、コマンドパレットから **`Todays Home: Open home`**（日本語UIでは `Todays Home: ホームを開く`）を実行してホームを開きます。
2. **実ノートを変更せずに試す（デモモード）**：初回画面の **「デモを試す」** ボタン、またはコマンド **`Todays Home: Try sample`**（日本語UIでは `Todays Home: デモを試す`）から体験できます。当日の日付基準でサンプルを生成し、常に「サンプルを表示中」「終了」バーを表示します。空き時間からの予定追加・タスク完了・元に戻す・元ノートのMarkdownプレビュー（`↗`）はすべてメモリ内で完結し、終了時に破棄されます。
3. **テスト用Vaultで実ノート連動を試す**：上の「Try with real Markdown notes in a test vault」にある2つのMarkdown（予定2件、今日期限のタスク1件、返信待ち1件）の日付 `2026-12-17` を今日の日付（`YYYY-MM-DD`）に置き換えて作成すると、今日の要点への表示・空き時間候補・ホームでの完了が元ノートの `- [x]` へ反映される動きを確認できます。

### 主な機能

- **今日の要点**：当日の締切と自分の優先タスクを最大3件、予定の合間の作業時間候補を最大3件表示します。候補を押すと時刻が入力された予定追加画面が開きます。
- **担当別・再確認フィルタ**：`今週中` / `自分の担当` / `返信待ち` / `他担当` / `要再確認` で絞り込めます。`#返信待ち`、`#承認待ち`、`#他担当`、`follow-up: YYYY-MM-DD` に対応します。
- **メモのタスク化・決定の記録**：メモ右端のボタンから内容を確認してタスクを作成でき（元メモは残ります）、「決定を記録」で決めたことと理由を `#decision` 付きで保存できます。
- **誤タップ防止＆単一Markdown保存**：本文は非リンク設計でスクロールやコピーがしやすく、右端の `↗` ボタンで元ノートの該当行を開きます。ダッシュボードからの入力は標準Markdownノート（デフォルト `Todays Home Inbox.md`、日本語プリセット時は `今日のホーム記録.md`）へ日付見出しごとに保存されます。

---

## Development

Run `node --test tests/dashboard.test.cjs` from the repository root. The tests use only the Node.js standard library and an in-memory vault.

## License

[MIT](LICENSE)
