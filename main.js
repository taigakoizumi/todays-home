'use strict';

const {
  ItemView,
  MarkdownRenderChild,
  MarkdownView,
  Modal,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
  getLanguage,
  normalizePath,
  setIcon,
} = require('obsidian');

const CODE_BLOCK_LANG = 'todays-home';
const DEMO_VIEW_TYPE = 'todays-home-demo';
const DEMO_CLOCK_MINUTES = 9 * 60 + 30;
const DEMO_WORK_HOURS = { start: 9 * 60, end: 18 * 60 };
const DEMO_MIN_GAP = 30;
const DEMO_BUFFER = 15;
const DATE_MILLISECONDS = 24 * 60 * 60 * 1000;
const SUPPORTED_LOCALES = ['en', 'zh', 'de', 'ru', 'ja'];
const WEEKDAYS = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  zh: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
  de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  ja: ['日', '月', '火', '水', '木', '金', '土'],
};

const DATE_HEADING_RE = /^(\d{4}-\d{2}-\d{2})(?:\b|\s|$)/;
const TASK_DEADLINE_RE = /(?:\[due::\s*(\d{4}-\d{2}-\d{2})(?!\d)\s*\]|(?:📅\s*|(?:due|期限|截止|frist|срок)\s*[:：]\s*)(\d{4}-\d{2}-\d{2})(?!\d))/i;
const TASK_LINE_RE = /^(\s*(?:[-*+]|\d+[.)])\s+\[) (\]\s+\S.*)$/;
const INLINE_TOKEN_RE = /(\[\[[^\]|]+(?:\|[^\]]+)?\]\]|\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\((?:https?:\/\/|mailto:)[^)\s]+\))/g;

const DEFAULT_DEADLINE_KEYWORDS = 'deadline, due, submit by, 截止, 截止日期, Frist, Abgabe, дедлайн, срок, 提出期限, 申込期限, 応募期限, 締切, 締め切り, 〆切';

const DEFAULT_SETTINGS = {
  language: 'auto',
  homeNotePath: "Todays Home.md",
  storageNotePath: "Todays Home Inbox.md",
  scheduleHeading: 'Schedule',
  memoHeading: 'Notes',
  taskHeading: 'Tasks',
  taskScope: 'vault',
  taskFolders: '',
  excludedFolders: 'Templates',
  deadlineWindowDays: 7,
  deadlineKeywords: DEFAULT_DEADLINE_KEYWORDS,
  excludeComment: '<!-- todays-home-ignore -->',
  sortScheduleByTime: true,
  showFooterHint: true,
  showBrief: true,
  workHours: '09:00-18:00',
  minGap: 45,
  buffer: 15,
  savedTaskMode: 'grouped',
  collapsedGroups: [],
};

const PRESETS = {
  en: {
    homeNotePath: "Todays Home.md",
    storageNotePath: "Todays Home Inbox.md",
    scheduleHeading: 'Schedule',
    memoHeading: 'Notes',
    taskHeading: 'Tasks',
    taskScope: 'vault',
    taskFolders: '',
    excludedFolders: 'Templates',
    deadlineKeywords: DEFAULT_DEADLINE_KEYWORDS,
    excludeComment: '<!-- todays-home-ignore -->',
  },
  zh: {
    homeNotePath: '今日主页.md',
    storageNotePath: '今日主页记录.md',
    scheduleHeading: '日程',
    memoHeading: '笔记',
    taskHeading: '任务',
    taskScope: 'vault',
    taskFolders: '',
    excludedFolders: 'Templates',
    deadlineKeywords: DEFAULT_DEADLINE_KEYWORDS,
    excludeComment: '<!-- todays-home-ignore -->',
  },
  de: {
    homeNotePath: 'Heutige Startseite.md',
    storageNotePath: 'Heutige Startseite Eingang.md',
    scheduleHeading: 'Termine',
    memoHeading: 'Notizen',
    taskHeading: 'Aufgaben',
    taskScope: 'vault',
    taskFolders: '',
    excludedFolders: 'Templates',
    deadlineKeywords: DEFAULT_DEADLINE_KEYWORDS,
    excludeComment: '<!-- todays-home-ignore -->',
  },
  ru: {
    homeNotePath: 'Главная сегодня.md',
    storageNotePath: 'Главная сегодня записи.md',
    scheduleHeading: 'Расписание',
    memoHeading: 'Заметки',
    taskHeading: 'Задачи',
    taskScope: 'vault',
    taskFolders: '',
    excludedFolders: 'Templates',
    deadlineKeywords: DEFAULT_DEADLINE_KEYWORDS,
    excludeComment: '<!-- todays-home-ignore -->',
  },
  ja: {
    homeNotePath: '今日のホーム.md',
    storageNotePath: '今日のホーム記録.md',
    scheduleHeading: '予定',
    memoHeading: 'メモ',
    taskHeading: 'タスク',
    taskScope: 'vault',
    taskFolders: '',
    excludedFolders: 'Templates',
    deadlineKeywords: DEFAULT_DEADLINE_KEYWORDS,
    excludeComment: '<!-- todays-home-ignore -->',
  },
};

const MESSAGES = {
  en: {
    pluginTitle: "Todays Home",
    ribbonTitle: "Open Todays Home",
    cmdOpen: 'Open home',
    cmdAddEvent: 'Add event',
    cmdAddMemo: 'Add note',
    cmdAddTask: 'Add task',
    cmdOpenStorage: 'Open inbox note',
    cmdTryDemo: 'Try sample',
    demoBtn: 'Try sample',
    demoInviteTitle: 'Try a 30-second morning plan',
    demoInviteDesc: 'Preview priorities, focus slots and task completion with sample data. Your notes and settings stay untouched.',
    demoBannerLabel: 'Showing sample',
    demoBannerDesc: 'Edits stay in memory and are discarded when you exit.',
    demoExitBtn: 'Exit',
    demoSourceTitle: path => `Sample note: ${path}`,
    demoSourceNote: 'In-memory sample Markdown. Your real vault is not modified.',
    demoViewTitle: 'Todays Home — Sample',
    prevDayTitle: 'Previous day',
    nextDayTitle: 'Next day',
    backToToday: 'Today',
    backToTodayTitle: 'Jump back to today',
    loading: 'Loading…',
    refreshTitle: 'Refresh',
    settingsTitle: 'Plugin settings',
    settingsLabel: 'Settings',
    statSchedule: 'Schedule',
    statDeadlines: 'Deadlines',
    statOverdue: 'Overdue',
    statTasks: 'Open tasks',
    statMemos: 'Notes',
    statDone: 'Done',
    statDoneTitle: 'Open completed tasks for this date in inbox note',
    scrollTo: label => `Scroll to ${label}`,
    btnAddEvent: 'Add event',
    btnAddMemo: 'Add note',
    btnAddTask: 'Add task',
    sectionSchedule: "Today's schedule",
    sectionDeadlines: days => `Deadlines (next ${days} days)`,
    sectionTasks: 'Open tasks',
    sectionMemos: "Today's notes",
    sectionScheduleForDay: date => `Schedule · ${date}`,
    sectionMemosForDay: date => `Notes · ${date}`,
    openScheduleBtn: 'Open schedule',
    openScheduleTitle: "Open today's schedule section",
    openScheduleForDayTitle: date => `Open schedule section for ${date}`,
    openMemoBtn: 'Open notes',
    openMemoTitle: "Open today's notes section",
    openMemoForDayTitle: date => `Open notes section for ${date}`,
    emptySchedule: 'No events scheduled for today.',
    emptyScheduleForDay: 'No events scheduled for this day.',
    emptyDeadlines: days => `No deadlines within the next ${days} days.`,
    emptyTasks: 'No open tasks.',
    emptyMemos: 'No notes recorded for today.',
    emptyMemosForDay: 'No notes recorded for this day.',
    allDay: 'All day',
    notePill: 'Note',
    inProgress: 'Now',
    nextUp: 'Next',
    deadlineBadge: 'Deadline',
    taskKind: 'Task',
    overdueDays: n => `${n}d overdue`,
    todayLabel: 'Today',
    tomorrowLabel: 'Tomorrow',
    inDays: n => `In ${n}d`,
    viewModeAria: 'Task view mode',
    modeGrouped: 'By note',
    modeDue: 'By due date',
    filterAria: 'Filter tasks',
    filterAll: 'All',
    filterOverdue: 'Overdue',
    filterToday: 'Due today',
    briefTitle: 'Daily brief',
    briefPreview: 'Day preview',
    freeSlots: 'Time to focus',
    slotAction: 'Plan an event',
    filterWeek: 'Through Sunday',
    filterMine: 'Mine',
    filterWaiting: 'Waiting',
    filterDelegated: 'Delegated',
    filterFollow: 'Follow up now',
    modalStatus: 'Responsibility',
    modalFollow: 'Follow-up date (optional)',
    btnDecision: 'Log decision',
    modalDecision: 'What did you decide?',
    modalReason: 'Reason',
    noticeDecision: 'Decision saved in notes.',
    btnPromote: 'Create task from note',
    noticeDuplicate: 'This task is already in the inbox.',
    settingsBrief: 'Show daily brief',
    settingsBriefDesc: 'Show up to three priorities and three gaps between timed events. A start time alone reserves 30 minutes unless it marks a deadline.',
    workHours: 'Working hours',
    workHoursDesc: 'Use a same-day range such as 09:00-18:00.',
    minGap: 'Minimum gap (minutes)',
    buffer: 'Buffer around events (minutes)',
    filterDue: 'With due date',
    taskSearchPlaceholder: 'Filter tasks…',
    taskSearchClearTitle: 'Clear search',
    emptyFilteredTasks: 'No tasks match the current filter.',
    clearFiltersBtn: 'Reset filters',
    groupOverdue: 'Overdue',
    groupDated: 'With due date',
    openNoteBtn: 'Note',
    openCompactBtn: 'Open',
    openGenericTitle: label => `Open ${label} (Cmd/Ctrl+click for new tab)`,
    openLineTitle: (path, heading, line) => `${path}${heading} (line ${line}) — Cmd/Ctrl+click for new tab`,
    openPathTitle: (path, heading) => `Open ${path}${heading} (Cmd/Ctrl+click for new tab)`,
    completeTaskAria: text => `Complete task: ${text}`,
    unreadableWarning: count => `Could not read ${count} note(s).`,
    loadError: 'Could not render the dashboard.',
    retryBtn: 'Reload',
    updatedAt: time => `Updated ${time}`,
    footerHint: 'Text is non-clickable to prevent accidental taps (use ↗ buttons to open source notes)',
    noticeTaskConflict: 'Could not update the task because the source note changed. Open the source note to edit it manually.',
    toastCompleted: summary => `Done: ${summary}`,
    toastUndo: 'Undo',
    noticeTaskRestored: 'Task marked incomplete again.',
    noticeTaskRestoreFailed: 'Could not undo task completion. Please check the source note.',
    noticeStorageOpenFailed: 'Could not open the inbox note.',
    noticeHomeOpenFailed: 'Could not open the home note.',
    modalAddEventTitle: 'Add event',
    modalEventLabel: 'Event',
    modalEventPlaceholder: 'Meeting, appointment, or milestone…',
    modalDateLabel: 'Date',
    modalTimeLabel: 'Time (optional)',
    modalTimePlaceholder: 'e.g. 09:00-10:30, 14:00, or leave empty for all day',
    modalAllDayToggle: 'All day',
    modalDeadlineToggle: 'Mark as deadline',
    deadlineTagText: 'deadline',
    modalAddMemoTitle: 'Add note',
    modalAddTaskTitle: 'Add task',
    modalMemoLabel: 'Note',
    modalTaskLabel: 'Task',
    modalMemoPlaceholder: 'Write a quick note or reminder…',
    modalTaskPlaceholder: 'What needs to be done…',
    modalDueLabel: 'Due date (optional)',
    presetToday: 'Today',
    presetTomorrow: 'Tomorrow',
    preset3Days: '+3 days',
    preset1Week: '+1 week',
    presetClear: 'Clear',
    btnCancel: 'Cancel',
    btnSave: 'Save',
    noticeSavedEvent: 'Event saved.',
    noticeSavedMemo: 'Note saved.',
    noticeSavedTask: 'Task saved.',
    noticeSaveFailed: 'Could not save entry. Please try again.',
    // Settings UI (Sentence case)
    settingsQuickSetup: 'Quick setup',
    settingsLanguageName: 'Display language',
    settingsLanguageDesc: 'Choose the interface language or follow the app setting.',
    settingsLanguageAuto: 'Auto (follow app language)',
    settingsLanguageEn: 'English',
    settingsLanguageZh: '简体中文 (Simplified Chinese)',
    settingsLanguageDe: 'Deutsch (German)',
    settingsLanguageRu: 'Русский (Russian)',
    settingsLanguageJa: '日本語 (Japanese)',
    settingsPresetName: 'Apply language preset',
    settingsPresetDesc: 'Fill note paths and heading names with a starter template.',
    settingsPresetApplyBtn: 'Apply',
    settingsPresetLabels: {
      en: 'English',
      zh: '简体中文',
      de: 'Deutsch',
      ru: 'Русский',
      ja: '日本語',
    },
    settingsPresetApplied: name => `Applied preset: ${name}.`,
    settingsGeneralHeading: 'Dashboard & storage',
    settingsHomePathName: 'Home note path',
    settingsHomePathDesc: 'Note opened by the ribbon icon and command. Created automatically if missing.',
    settingsStoragePathName: 'Storage note path',
    settingsStoragePathDesc: 'Markdown note where events, notes, and quick tasks added from the dashboard are saved. Created automatically if missing.',
    settingsScheduleHeadingName: 'Schedule heading',
    settingsScheduleHeadingDesc: 'Level-3 heading (###) under each date section (## YYYY-MM-DD) for events.',
    settingsMemoHeadingName: 'Notes heading',
    settingsMemoHeadingDesc: 'Level-3 heading (###) under each date section (## YYYY-MM-DD) for quick notes.',
    settingsTaskHeadingName: 'Tasks heading',
    settingsTaskHeadingDesc: 'Level-3 heading (###) under each date section (## YYYY-MM-DD) for quick tasks.',
    settingsTasksHeading: 'Tasks & deadlines',
    settingsTaskScopeName: 'Task scan scope',
    settingsTaskScopeDesc: 'Choose which notes are scanned for open checkboxes.',
    settingsTaskScopeVault: 'Entire vault (excluding excluded folders)',
    settingsTaskScopeFolders: 'Storage note and specified folders only',
    settingsTaskFoldersName: 'Task folders',
    settingsTaskFoldersDesc: 'Folders to scan when scope is set to specified folders (one per line or comma-separated).',
    settingsExcludedFoldersName: 'Excluded folders',
    settingsExcludedFoldersDesc: 'Folders to skip during scanning (one per line or comma-separated).',
    settingsDeadlineDaysName: 'Upcoming deadline window (days)',
    settingsDeadlineDaysDesc: 'Number of days ahead to show in the deadlines section (1–90).',
    settingsDeadlineKeywordsName: 'Schedule deadline keywords',
    settingsDeadlineKeywordsDesc: 'Comma- or newline-separated keywords that flag a schedule line as a deadline.',
    settingsExcludeCommentName: 'Section ignore comment',
    settingsExcludeCommentDesc: 'Place this comment right below a heading to exclude checklists under that heading.',
    settingsDisplayHeading: 'Display',
    settingsSortScheduleName: 'Sort schedule by time',
    settingsSortScheduleDesc: 'Display all-day events first, followed by timed events in chronological order.',
    settingsFooterHintName: 'Show footer hint',
    settingsFooterHintDesc: 'Display the non-clickable text reminder in the dashboard footer.',
    settingsSupportHeading: 'Support development',
    settingsSupportName: 'Enjoying this plugin?',
    settingsSupportDesc: 'This plugin is free and open source. You can support ongoing maintenance via the funding link.',
    settingsSupportBtn: 'Support developer',
  },
  zh: {
    pluginTitle: "Todays Home",
    ribbonTitle: "打开 Todays Home",
    cmdOpen: '打开主页',
    cmdAddEvent: '添加日程',
    cmdAddMemo: '添加笔记',
    cmdAddTask: '添加任务',
    cmdOpenStorage: '打开记录笔记',
    cmdTryDemo: '试用示例',
    demoBtn: '试用示例',
    demoInviteTitle: '用 30 秒体验晨间规划',
    demoInviteDesc: '使用示例数据体验优先事项、可专注时段与任务完成，不会修改您的真实笔记或设置。',
    demoBannerLabel: '正在显示示例',
    demoBannerDesc: '更改仅保留在内存中，退出后自动清除。',
    demoExitBtn: '退出',
    demoSourceTitle: path => `示例笔记：${path}`,
    demoSourceNote: '这是内存中的示例 Markdown，不会修改您的真实仓库。',
    demoViewTitle: 'Todays Home — 示例',
    prevDayTitle: '前一天',
    nextDayTitle: '后一天',
    backToToday: '回到今天',
    backToTodayTitle: '返回今天',
    loading: '加载中…',
    refreshTitle: '刷新',
    settingsTitle: '插件设置',
    settingsLabel: '设置',
    statSchedule: '日程',
    statDeadlines: '截止',
    statOverdue: '已逾期',
    statTasks: '未完成',
    statMemos: '笔记',
    statDone: '已完成',
    statDoneTitle: '在记录笔记中打开该日期的任务区块',
    scrollTo: label => `跳转到「${label}」`,
    btnAddEvent: '添加日程',
    btnAddMemo: '添加笔记',
    btnAddTask: '添加任务',
    sectionSchedule: '今日日程',
    sectionDeadlines: days => `近 ${days} 天截止`,
    sectionTasks: '未完成任务',
    sectionMemos: '今日笔记',
    sectionScheduleForDay: date => `日程 · ${date}`,
    sectionMemosForDay: date => `笔记 · ${date}`,
    openScheduleBtn: '打开日程',
    openScheduleTitle: '打开今日日程所在位置',
    openScheduleForDayTitle: date => `打开 ${date} 的日程区块`,
    openMemoBtn: '打开笔记',
    openMemoTitle: '打开今日笔记所在位置',
    openMemoForDayTitle: date => `打开 ${date} 的笔记区块`,
    emptySchedule: '今天暂无日程安排。',
    emptyScheduleForDay: '这一天暂无日程安排。',
    emptyDeadlines: days => `未来 ${days} 天内暂无截止项。`,
    emptyTasks: '暂无未完成任务。',
    emptyMemos: '今天暂无笔记记录。',
    emptyMemosForDay: '这一天暂无笔记记录。',
    allDay: '全天',
    notePill: '备注',
    inProgress: '进行中',
    nextUp: '下一个',
    deadlineBadge: '截止',
    taskKind: '任务',
    overdueDays: n => `已逾期 ${n} 天`,
    todayLabel: '今天',
    tomorrowLabel: '明天',
    inDays: n => `${n} 天后`,
    viewModeAria: '任务视图模式',
    modeGrouped: '按笔记',
    modeDue: '按截止日期',
    filterAria: '筛选任务',
    filterAll: '全部',
    filterOverdue: '已逾期',
    filterToday: '今天截止',
    briefTitle: '今日概览',
    briefPreview: '日程预览',
    freeSlots: '可专注时段',
    slotAction: '安排日程',
    filterWeek: '截至周日',
    filterMine: '我的任务',
    filterWaiting: '等待回复',
    filterDelegated: '已委派',
    filterFollow: '需要跟进',
    modalStatus: '负责人',
    modalFollow: '跟进日期（可选）',
    btnDecision: '记录决定',
    modalDecision: '决定了什么？',
    modalReason: '理由',
    noticeDecision: '决定已保存至笔记。',
    btnPromote: '从笔记创建任务',
    noticeDuplicate: '收件箱中已有此任务。',
    settingsBrief: '显示每日概览',
    settingsBriefDesc: '最多显示三项优先事项和三个空闲时段。只有开始时间的日程按 30 分钟计算，截止事项除外。',
    workHours: '工作时段',
    workHoursDesc: '请输入同一天内的时段，如 09:00-18:00。',
    minGap: '最短空闲时长（分钟）',
    buffer: '日程前后缓冲时间（分钟）',
    filterDue: '有截止日期',
    taskSearchPlaceholder: '搜索任务…',
    taskSearchClearTitle: '清除搜索',
    emptyFilteredTasks: '没有符合当前筛选条件的任务。',
    clearFiltersBtn: '重置筛选',
    groupOverdue: '已逾期',
    groupDated: '有截止日期',
    openNoteBtn: '笔记',
    openCompactBtn: '打开',
    openGenericTitle: label => `打开 ${label}（Cmd/Ctrl+点击在新标签页打开）`,
    openLineTitle: (path, heading, line) => `打开 ${path}${heading}（第 ${line} 行）— Cmd/Ctrl+点击在新标签页打开`,
    openPathTitle: (path, heading) => `打开 ${path}${heading}（Cmd/Ctrl+点击在新标签页打开）`,
    completeTaskAria: text => `完成任务：${text}`,
    unreadableWarning: count => `有 ${count} 篇笔记无法读取。`,
    loadError: '无法渲染仪表盘。',
    retryBtn: '重新加载',
    updatedAt: time => `更新于 ${time}`,
    footerHint: '正文不可点击以防误触（请点击 ↗ 按钮打开源笔记）',
    noticeTaskConflict: '源笔记内容已变更，无法更新任务。请点击右侧按钮打开源笔记手动修改。',
    toastCompleted: summary => `已完成：${summary}`,
    toastUndo: '撤回',
    noticeTaskRestored: '已将任务恢复为未完成。',
    noticeTaskRestoreFailed: '无法撤回任务完成状态，请检查源笔记。',
    noticeStorageOpenFailed: '无法打开记录笔记。',
    noticeHomeOpenFailed: '无法打开主页笔记。',
    modalAddEventTitle: '添加日程',
    modalEventLabel: '日程内容',
    modalEventPlaceholder: '会议、安排或重要节点…',
    modalDateLabel: '日期',
    modalTimeLabel: '时间（可选）',
    modalTimePlaceholder: '例如 09:00-10:30、14:00，留空表示全天',
    modalAllDayToggle: '全天',
    modalDeadlineToggle: '标记为截止项',
    deadlineTagText: '截止',
    modalAddMemoTitle: '添加笔记',
    modalAddTaskTitle: '添加任务',
    modalMemoLabel: '笔记',
    modalTaskLabel: '任务',
    modalMemoPlaceholder: '输入想法或待记事项…',
    modalTaskPlaceholder: '输入待办任务…',
    modalDueLabel: '截止日期（可选）',
    presetToday: '今天',
    presetTomorrow: '明天',
    preset3Days: '3天后',
    preset1Week: '1周后',
    presetClear: '清除',
    btnCancel: '取消',
    btnSave: '保存',
    noticeSavedEvent: '已保存日程。',
    noticeSavedMemo: '已保存笔记。',
    noticeSavedTask: '已保存任务。',
    noticeSaveFailed: '保存失败，请重试。',
    settingsQuickSetup: '快速设置',
    settingsLanguageName: '显示语言',
    settingsLanguageDesc: '选择界面显示语言，或跟随应用语言设置。',
    settingsLanguageAuto: '自动（跟随应用语言）',
    settingsLanguageEn: 'English',
    settingsLanguageZh: '简体中文',
    settingsLanguageDe: 'Deutsch',
    settingsLanguageRu: 'Русский',
    settingsLanguageJa: '日本語',
    settingsPresetName: '应用语言预设',
    settingsPresetDesc: '一键填充笔记路径和标题名称模板。',
    settingsPresetApplyBtn: '应用',
    settingsPresetLabels: {
      en: 'English',
      zh: '简体中文',
      de: 'Deutsch',
      ru: 'Русский',
      ja: '日本語',
    },
    settingsPresetApplied: name => `已应用预设：${name}。`,
    settingsGeneralHeading: '仪表盘与数据保存',
    settingsHomePathName: '主页笔记路径',
    settingsHomePathDesc: '点击侧边栏图标或命令时打开的笔记，若不存在将自动创建。',
    settingsStoragePathName: '记录笔记路径',
    settingsStoragePathDesc: '保存通过仪表盘添加的日程、笔记和任务的 Markdown 文件，若不存在将自动创建。',
    settingsScheduleHeadingName: '日程标题名',
    settingsScheduleHeadingDesc: '各日期区块（## YYYY-MM-DD）下用于存放日程的三级标题（###）。',
    settingsMemoHeadingName: '笔记标题名',
    settingsMemoHeadingDesc: '各日期区块（## YYYY-MM-DD）下用于存放笔记的三级标题（###）。',
    settingsTaskHeadingName: '任务标题名',
    settingsTaskHeadingDesc: '各日期区块（## YYYY-MM-DD）下用于存放任务的三级标题（###）。',
    settingsTasksHeading: '任务与截止日期',
    settingsTaskScopeName: '任务扫描范围',
    settingsTaskScopeDesc: '选择从哪些笔记中汇总未完成任务。',
    settingsTaskScopeVault: '整个仓库（排除指定文件夹）',
    settingsTaskScopeFolders: '仅记录笔记和指定文件夹',
    settingsTaskFoldersName: '任务文件夹',
    settingsTaskFoldersDesc: '当范围为“指定文件夹”时要扫描的文件夹（每行一个或逗号分隔）。',
    settingsExcludedFoldersName: '排除文件夹',
    settingsExcludedFoldersDesc: '扫描时跳过的文件夹（每行一个或逗号分隔）。',
    settingsDeadlineDaysName: '截止日期显示天数',
    settingsDeadlineDaysDesc: '在截止区域显示的未来天数（1–90）。',
    settingsDeadlineKeywordsName: '日程截止关键词',
    settingsDeadlineKeywordsDesc: '用逗号或换行分隔的关键词，包含这些词的日程行将被标记为截止项。',
    settingsExcludeCommentName: '排除区块注释',
    settingsExcludeCommentDesc: '将该注释放在标题正下方，即可排除该标题下的所有复选框。',
    settingsDisplayHeading: '显示',
    settingsSortScheduleName: '按时间排序日程',
    settingsSortScheduleDesc: '全天日程优先，其余按时间先后顺序排列。',
    settingsFooterHintName: '显示底部提示',
    settingsFooterHintDesc: '在仪表盘底部显示正文防误触提示。',
    settingsSupportHeading: '支持开发',
    settingsSupportName: '喜欢这个插件吗？',
    settingsSupportDesc: '本插件免费且开源，您可以通过赞助链接支持后续维护与更新。',
    settingsSupportBtn: '支持开发者',
  },
  de: {
    pluginTitle: "Todays Home",
    ribbonTitle: "Todays Home öffnen",
    cmdOpen: 'Startseite öffnen',
    cmdAddEvent: 'Termin hinzufügen',
    cmdAddMemo: 'Notiz hinzufügen',
    cmdAddTask: 'Aufgabe hinzufügen',
    cmdOpenStorage: 'Eingangsnotiz öffnen',
    cmdTryDemo: 'Beispiel testen',
    demoBtn: 'Beispiel testen',
    demoInviteTitle: 'Morgenplanung in 30 Sekunden testen',
    demoInviteDesc: 'Teste Prioritäten, Fokuszeit und Aufgaben mit Beispieldaten. Deine Notizen und Einstellungen bleiben unverändert.',
    demoBannerLabel: 'Beispielansicht',
    demoBannerDesc: 'Änderungen bleiben im Speicher und werden beim Beenden verworfen.',
    demoExitBtn: 'Beenden',
    demoSourceTitle: path => `Beispielnotiz: ${path}`,
    demoSourceNote: 'Beispiel-Markdown im Speicher. Dein echter Vault wird nicht verändert.',
    demoViewTitle: 'Todays Home — Beispiel',
    prevDayTitle: 'Vorheriger Tag',
    nextDayTitle: 'Nächster Tag',
    backToToday: 'Heute',
    backToTodayTitle: 'Zurück zu heute',
    loading: 'Wird geladen…',
    refreshTitle: 'Aktualisieren',
    settingsTitle: 'Plugin-Einstellungen',
    settingsLabel: 'Einstellungen',
    statSchedule: 'Termine',
    statDeadlines: 'Fristen',
    statOverdue: 'Überfällig',
    statTasks: 'Offene Aufgaben',
    statMemos: 'Notizen',
    statDone: 'Erledigt',
    statDoneTitle: 'Aufgabenabschnitt dieses Tages in der Eingangsnotiz öffnen',
    scrollTo: label => `Zu „${label}“ scrollen`,
    btnAddEvent: 'Termin hinzufügen',
    btnAddMemo: 'Notiz hinzufügen',
    btnAddTask: 'Aufgabe hinzufügen',
    sectionSchedule: 'Heutige Termine',
    sectionDeadlines: days => `Fristen (nächste ${days} Tage)`,
    sectionTasks: 'Offene Aufgaben',
    sectionMemos: 'Heutige Notizen',
    sectionScheduleForDay: date => `Termine · ${date}`,
    sectionMemosForDay: date => `Notizen · ${date}`,
    openScheduleBtn: 'Termine öffnen',
    openScheduleTitle: 'Heutigen Terminabschnitt öffnen',
    openScheduleForDayTitle: date => `Terminabschnitt für ${date} öffnen`,
    openMemoBtn: 'Notizen öffnen',
    openMemoTitle: 'Heutigen Notizabschnitt öffnen',
    openMemoForDayTitle: date => `Notizabschnitt für ${date} öffnen`,
    emptySchedule: 'Keine Termine für heute geplant.',
    emptyScheduleForDay: 'Keine Termine für diesen Tag geplant.',
    emptyDeadlines: days => `Keine Fristen in den nächsten ${days} Tagen.`,
    emptyTasks: 'Keine offenen Aufgaben.',
    emptyMemos: 'Keine Notizen für heute erfasst.',
    emptyMemosForDay: 'Keine Notizen für diesen Tag erfasst.',
    allDay: 'Ganztägig',
    notePill: 'Hinweis',
    inProgress: 'Läuft',
    nextUp: 'Als Nächstes',
    deadlineBadge: 'Frist',
    taskKind: 'Aufgabe',
    overdueDays: n => `${n} T. überfällig`,
    todayLabel: 'Heute',
    tomorrowLabel: 'Morgen',
    inDays: n => `In ${n} T.`,
    viewModeAria: 'Ansichtsmodus für Aufgaben',
    modeGrouped: 'Nach Notiz',
    modeDue: 'Nach Fälligkeit',
    filterAria: 'Aufgaben filtern',
    filterAll: 'Alle',
    filterOverdue: 'Überfällig',
    filterToday: 'Heute fällig',
    briefTitle: 'Tagesüberblick',
    briefPreview: 'Tagesvorschau',
    freeSlots: 'Fokuszeit',
    slotAction: 'Termin planen',
    filterWeek: 'Bis Sonntag',
    filterMine: 'Meine Aufgaben',
    filterWaiting: 'Warten auf Antwort',
    filterDelegated: 'Delegiert',
    filterFollow: 'Jetzt nachfragen',
    modalStatus: 'Zuständigkeit',
    modalFollow: 'Nachfragen am (optional)',
    btnDecision: 'Entscheidung festhalten',
    modalDecision: 'Was wurde entschieden?',
    modalReason: 'Grund',
    noticeDecision: 'Entscheidung in den Notizen gespeichert.',
    btnPromote: 'Aufgabe aus Notiz erstellen',
    noticeDuplicate: 'Diese Aufgabe ist bereits im Eingang.',
    settingsBrief: 'Tagesüberblick anzeigen',
    settingsBriefDesc: 'Zeigt bis zu drei Prioritäten und drei freie Zeitfenster. Termine ohne Endzeit belegen 30 Minuten, außer bei Fristen.',
    workHours: 'Arbeitszeit',
    workHoursDesc: 'Zeitraum am selben Tag, z. B. 09:00-18:00.',
    minGap: 'Mindestdauer (Minuten)',
    buffer: 'Puffer vor und nach Terminen (Minuten)',
    filterDue: 'Mit Fälligkeit',
    taskSearchPlaceholder: 'Aufgaben filtern…',
    taskSearchClearTitle: 'Suche leeren',
    emptyFilteredTasks: 'Keine Aufgaben entsprechen dem aktuellen Filter.',
    clearFiltersBtn: 'Filter zurücksetzen',
    groupOverdue: 'Überfällig',
    groupDated: 'Mit Fälligkeit',
    openNoteBtn: 'Notiz',
    openCompactBtn: 'Öffnen',
    openGenericTitle: label => `${label} öffnen (Cmd/Strg+Klick für neuen Tab)`,
    openLineTitle: (path, heading, line) => `${path}${heading} (Zeile ${line}) — Cmd/Strg+Klick für neuen Tab`,
    openPathTitle: (path, heading) => `${path}${heading} öffnen (Cmd/Strg+Klick für neuen Tab)`,
    completeTaskAria: text => `Aufgabe abschließen: ${text}`,
    unreadableWarning: count => `${count} Notiz(en) konnten nicht gelesen werden.`,
    loadError: 'Das Dashboard konnte nicht geladen werden.',
    retryBtn: 'Neu laden',
    updatedAt: time => `Aktualisiert ${time}`,
    footerHint: 'Text ist nicht anklickbar gegen versehentliches Tippen (Quellnotiz über ↗ öffnen)',
    noticeTaskConflict: 'Die Aufgabe konnte nicht aktualisiert werden, da sich die Quellnotiz geändert hat. Bitte manuell prüfen.',
    toastCompleted: summary => `Erledigt: ${summary}`,
    toastUndo: 'Rückgängig',
    noticeTaskRestored: 'Aufgabe wieder als offen markiert.',
    noticeTaskRestoreFailed: 'Abschluss konnte nicht rückgängig gemacht werden. Bitte Quellnotiz prüfen.',
    noticeStorageOpenFailed: 'Die Eingangsnotiz konnte nicht geöffnet werden.',
    noticeHomeOpenFailed: 'Die Startseiten-Notiz konnte nicht geöffnet werden.',
    modalAddEventTitle: 'Termin hinzufügen',
    modalEventLabel: 'Termin',
    modalEventPlaceholder: 'Besprechung, Termin oder Meilenstein…',
    modalDateLabel: 'Datum',
    modalTimeLabel: 'Uhrzeit (optional)',
    modalTimePlaceholder: 'z. B. 09:00-10:30, 14:00 oder leer für ganztägig',
    modalAllDayToggle: 'Ganztägig',
    modalDeadlineToggle: 'Als Frist markieren',
    deadlineTagText: 'Frist',
    modalAddMemoTitle: 'Notiz hinzufügen',
    modalAddTaskTitle: 'Aufgabe hinzufügen',
    modalMemoLabel: 'Notiz',
    modalTaskLabel: 'Aufgabe',
    modalMemoPlaceholder: 'Schnelle Notiz oder Erinnerung eingeben…',
    modalTaskPlaceholder: 'Was steht an…',
    modalDueLabel: 'Fälligkeitsdatum (optional)',
    presetToday: 'Heute',
    presetTomorrow: 'Morgen',
    preset3Days: '+3 Tage',
    preset1Week: '+1 Woche',
    presetClear: 'Leeren',
    btnCancel: 'Abbrechen',
    btnSave: 'Speichern',
    noticeSavedEvent: 'Termin gespeichert.',
    noticeSavedMemo: 'Notiz gespeichert.',
    noticeSavedTask: 'Aufgabe gespeichert.',
    noticeSaveFailed: 'Speichern fehlgeschlagen. Bitte erneut versuchen.',
    settingsQuickSetup: 'Schnelleinrichtung',
    settingsLanguageName: 'Anzeigesprache',
    settingsLanguageDesc: 'Sprache der Oberfläche wählen oder der App-Sprache folgen.',
    settingsLanguageAuto: 'Automatisch (App-Sprache folgen)',
    settingsLanguageEn: 'English',
    settingsLanguageZh: '简体中文',
    settingsLanguageDe: 'Deutsch',
    settingsLanguageRu: 'Русский',
    settingsLanguageJa: '日本語',
    settingsPresetName: 'Sprachvorlage anwenden',
    settingsPresetDesc: 'Notizpfade und Überschriften mit einer Vorlage ausfüllen.',
    settingsPresetApplyBtn: 'Anwenden',
    settingsPresetLabels: {
      en: 'English',
      zh: '简体中文',
      de: 'Deutsch',
      ru: 'Русский',
      ja: '日本語',
    },
    settingsPresetApplied: name => `Vorlage angewendet: ${name}.`,
    settingsGeneralHeading: 'Dashboard & Speicherung',
    settingsHomePathName: 'Pfad der Startseiten-Notiz',
    settingsHomePathDesc: 'Notiz für Seitenleisten-Symbol und Befehl. Wird automatisch erstellt, falls nicht vorhanden.',
    settingsStoragePathName: 'Pfad der Eingangsnotiz',
    settingsStoragePathDesc: 'Markdown-Notiz, in der über das Dashboard erfasste Termine, Notizen und Aufgaben gespeichert werden.',
    settingsScheduleHeadingName: 'Überschrift für Termine',
    settingsScheduleHeadingDesc: 'Überschrift der Ebene 3 (###) unter jedem Datum (## YYYY-MM-DD) für Termine.',
    settingsMemoHeadingName: 'Überschrift für Notizen',
    settingsMemoHeadingDesc: 'Überschrift der Ebene 3 (###) unter jedem Datum (## YYYY-MM-DD) für Notizen.',
    settingsTaskHeadingName: 'Überschrift für Aufgaben',
    settingsTaskHeadingDesc: 'Überschrift der Ebene 3 (###) unter jedem Datum (## YYYY-MM-DD) für Aufgaben.',
    settingsTasksHeading: 'Aufgaben & Fristen',
    settingsTaskScopeName: 'Suchbereich für Aufgaben',
    settingsTaskScopeDesc: 'Wählen, welche Notizen nach offenen Kontrollkästchen durchsucht werden.',
    settingsTaskScopeVault: 'Gesamter Vault (ohne ausgeschlossene Ordner)',
    settingsTaskScopeFolders: 'Nur Eingangsnotiz und angegebene Ordner',
    settingsTaskFoldersName: 'Aufgaben-Ordner',
    settingsTaskFoldersDesc: 'Zu durchsuchende Ordner bei eingeschränktem Suchbereich (zeilen- oder kommagetrennt).',
    settingsExcludedFoldersName: 'Ausgeschlossene Ordner',
    settingsExcludedFoldersDesc: 'Ordner, die beim Scannen übersprungen werden (zeilen- oder kommagetrennt).',
    settingsDeadlineDaysName: 'Zeitraum für anstehende Fristen (Tage)',
    settingsDeadlineDaysDesc: 'Anzahl der Tage im Voraus im Abschnitt „Fristen“ (1–90).',
    settingsDeadlineKeywordsName: 'Schlüsselwörter für Termin-Fristen',
    settingsDeadlineKeywordsDesc: 'Komma- oder zeilengetrennte Begriffe, die einen Termin als Frist markieren.',
    settingsExcludeCommentName: 'Kommentar zum Ausschließen von Abschnitten',
    settingsExcludeCommentDesc: 'Direkt unter einer Überschrift einfügen, um Checklisten darunter auszuschließen.',
    settingsDisplayHeading: 'Anzeige',
    settingsSortScheduleName: 'Termine nach Uhrzeit sortieren',
    settingsSortScheduleDesc: 'Ganztägige Termine zuerst, danach zeitliche Einträge chronologisch anzeigen.',
    settingsFooterHintName: 'Hinweis in der Fußzeile anzeigen',
    settingsFooterHintDesc: 'Hinweis zum nicht anklickbaren Text am unteren Rand anzeigen.',
    settingsSupportHeading: 'Entwicklung unterstützen',
    settingsSupportName: 'Gefällt dir dieses Plugin?',
    settingsSupportDesc: 'Dieses Plugin ist kostenlos und Open Source. Du kannst die Weiterentwicklung über den Unterstützungslink fördern.',
    settingsSupportBtn: 'Entwicklung unterstützen',
  },
  ru: {
    pluginTitle: "Todays Home",
    ribbonTitle: "Открыть Todays Home",
    cmdOpen: 'Открыть главную',
    cmdAddEvent: 'Добавить событие',
    cmdAddMemo: 'Добавить заметку',
    cmdAddTask: 'Добавить задачу',
    cmdOpenStorage: 'Открыть заметку записей',
    cmdTryDemo: 'Открыть пример',
    demoBtn: 'Открыть пример',
    demoInviteTitle: 'Попробуйте утренний план за 30 секунд',
    demoInviteDesc: 'Оцените приоритеты, свободные интервалы и завершение задач на примере. Ваши заметки и настройки не изменятся.',
    demoBannerLabel: 'Показан пример',
    demoBannerDesc: 'Изменения хранятся только в памяти и сбрасываются при выходе.',
    demoExitBtn: 'Выйти',
    demoSourceTitle: path => `Пример заметки: ${path}`,
    demoSourceNote: 'Пример Markdown в памяти. Ваше реальное хранилище не изменяется.',
    demoViewTitle: 'Todays Home — Пример',
    prevDayTitle: 'Предыдущий день',
    nextDayTitle: 'Следующий день',
    backToToday: 'Сегодня',
    backToTodayTitle: 'Вернуться к сегодняшнему дню',
    loading: 'Загрузка…',
    refreshTitle: 'Обновить',
    settingsTitle: 'Настройки плагина',
    settingsLabel: 'Настройки',
    statSchedule: 'Расписание',
    statDeadlines: 'Дедлайны',
    statOverdue: 'Просрочено',
    statTasks: 'Задачи',
    statMemos: 'Заметки',
    statDone: 'Готово',
    statDoneTitle: 'Открыть раздел задач за этот день в заметке записей',
    scrollTo: label => `Перейти к разделу «${label}»`,
    btnAddEvent: 'Добавить событие',
    btnAddMemo: 'Добавить заметку',
    btnAddTask: 'Добавить задачу',
    sectionSchedule: 'Расписание на сегодня',
    sectionDeadlines: days => `Дедлайны (ближ. ${days} дн.)`,
    sectionTasks: 'Открытые задачи',
    sectionMemos: 'Заметки за сегодня',
    sectionScheduleForDay: date => `Расписание · ${date}`,
    sectionMemosForDay: date => `Заметки · ${date}`,
    openScheduleBtn: 'Открыть расписание',
    openScheduleTitle: 'Открыть сегодняшний раздел расписания',
    openScheduleForDayTitle: date => `Открыть раздел расписания за ${date}`,
    openMemoBtn: 'Открыть заметки',
    openMemoTitle: 'Открыть сегодняшний раздел заметок',
    openMemoForDayTitle: date => `Открыть раздел заметок за ${date}`,
    emptySchedule: 'На сегодня событий не запланировано.',
    emptyScheduleForDay: 'На этот день событий не запланировано.',
    emptyDeadlines: days => `В ближайшие ${days} дн. дедлайнов нет.`,
    emptyTasks: 'Открытых задач нет.',
    emptyMemos: 'Заметок за сегодня пока нет.',
    emptyMemosForDay: 'Заметок за этот день пока нет.',
    allDay: 'Весь день',
    notePill: 'Запись',
    inProgress: 'Сейчас',
    nextUp: 'Далее',
    deadlineBadge: 'Дедлайн',
    taskKind: 'Задача',
    overdueDays: n => `Просрочено: ${n} дн.`,
    todayLabel: 'Сегодня',
    tomorrowLabel: 'Завтра',
    inDays: n => `Через ${n} дн.`,
    viewModeAria: 'Режим отображения задач',
    modeGrouped: 'По заметкам',
    modeDue: 'По сроку',
    filterAria: 'Фильтр задач',
    filterAll: 'Все',
    filterOverdue: 'Просрочено',
    filterToday: 'На сегодня',
    briefTitle: 'План дня',
    briefPreview: 'Обзор дня',
    freeSlots: 'Свободное время',
    slotAction: 'Запланировать событие',
    filterWeek: 'До воскресенья',
    filterMine: 'Мои задачи',
    filterWaiting: 'Ожидаю ответа',
    filterDelegated: 'Поручено',
    filterFollow: 'Пора напомнить',
    modalStatus: 'Ответственный',
    modalFollow: 'Дата напоминания (необязательно)',
    btnDecision: 'Записать решение',
    modalDecision: 'Какое решение принято?',
    modalReason: 'Причина',
    noticeDecision: 'Решение сохранено в заметках.',
    btnPromote: 'Создать задачу из заметки',
    noticeDuplicate: 'Такая задача уже есть во входящих.',
    settingsBrief: 'Показывать план дня',
    settingsBriefDesc: 'До трёх приоритетов и трёх свободных интервалов. Событие без времени окончания занимает 30 минут, кроме крайних сроков.',
    workHours: 'Рабочее время',
    workHoursDesc: 'Интервал в пределах дня, например 09:00-18:00.',
    minGap: 'Минимальный интервал (мин.)',
    buffer: 'Запас до и после событий (мин.)',
    filterDue: 'Со сроком',
    taskSearchPlaceholder: 'Поиск задач…',
    taskSearchClearTitle: 'Очистить поиск',
    emptyFilteredTasks: 'Нет задач, соответствующих текущему фильтру.',
    clearFiltersBtn: 'Сбросить фильтры',
    groupOverdue: 'Просрочено',
    groupDated: 'Со сроком',
    openNoteBtn: 'Заметка',
    openCompactBtn: 'Открыть',
    openGenericTitle: label => `Открыть ${label} (Cmd/Ctrl+клик — новая вкладка)`,
    openLineTitle: (path, heading, line) => `${path}${heading} (строка ${line}) — Cmd/Ctrl+клик для новой вкладки`,
    openPathTitle: (path, heading) => `Открыть ${path}${heading} (Cmd/Ctrl+клик — новая вкладка)`,
    completeTaskAria: text => `Завершить задачу: ${text}`,
    unreadableWarning: count => `Не удалось прочитать заметок: ${count}.`,
    loadError: 'Не удалось отобразить панель.',
    retryBtn: 'Повторить',
    updatedAt: time => `Обновлено ${time}`,
    footerHint: 'Текст некликабелен для защиты от случайных нажатий (переход по кнопке ↗)',
    noticeTaskConflict: 'Не удалось обновить задачу, так как исходная заметка изменилась. Откройте её вручную.',
    toastCompleted: summary => `Готово: ${summary}`,
    toastUndo: 'Отменить',
    noticeTaskRestored: 'Задача снова отмечена как невыполненная.',
    noticeTaskRestoreFailed: 'Не удалось отменить выполнение. Проверьте исходную заметку.',
    noticeStorageOpenFailed: 'Не удалось открыть заметку для записей.',
    noticeHomeOpenFailed: 'Не удалось открыть главную заметку.',
    modalAddEventTitle: 'Добавить событие',
    modalEventLabel: 'Событие',
    modalEventPlaceholder: 'Встреча, звонок или важная дата…',
    modalDateLabel: 'Дата',
    modalTimeLabel: 'Время (необязательно)',
    modalTimePlaceholder: 'напр. 09:00-10:30, 14:00 или оставьте пустым на весь день',
    modalAllDayToggle: 'Весь день',
    modalDeadlineToggle: 'Отметить как дедлайн',
    deadlineTagText: 'дедлайн',
    modalAddMemoTitle: 'Добавить заметку',
    modalAddTaskTitle: 'Добавить задачу',
    modalMemoLabel: 'Заметка',
    modalTaskLabel: 'Задача',
    modalMemoPlaceholder: 'Запишите мысль или напоминание…',
    modalTaskPlaceholder: 'Что нужно сделать…',
    modalDueLabel: 'Срок (необязательно)',
    presetToday: 'Сегодня',
    presetTomorrow: 'Завтра',
    preset3Days: '+3 дня',
    preset1Week: '+1 неделя',
    presetClear: 'Очистить',
    btnCancel: 'Отмена',
    btnSave: 'Сохранить',
    noticeSavedEvent: 'Событие сохранено.',
    noticeSavedMemo: 'Заметка сохранена.',
    noticeSavedTask: 'Задача сохранена.',
    noticeSaveFailed: 'Не удалось сохранить запись. Попробуйте ещё раз.',
    settingsQuickSetup: 'Быстрая настройка',
    settingsLanguageName: 'Язык интерфейса',
    settingsLanguageDesc: 'Выберите язык интерфейса или используйте язык приложения.',
    settingsLanguageAuto: 'Авто (как в приложении)',
    settingsLanguageEn: 'English',
    settingsLanguageZh: '简体中文',
    settingsLanguageDe: 'Deutsch',
    settingsLanguageRu: 'Русский',
    settingsLanguageJa: '日本語',
    settingsPresetName: 'Применить языковой пресет',
    settingsPresetDesc: 'Заполнить пути к заметкам и заголовки по готовому шаблону.',
    settingsPresetApplyBtn: 'Применить',
    settingsPresetLabels: {
      en: 'English',
      zh: '简体中文',
      de: 'Deutsch',
      ru: 'Русский',
      ja: '日本語',
    },
    settingsPresetApplied: name => `Пресет применён: ${name}.`,
    settingsGeneralHeading: 'Панель и хранение',
    settingsHomePathName: 'Путь к главной заметке',
    settingsHomePathDesc: 'Заметка, открываемая с боковой панели и командой. Создаётся автоматически при отсутствии.',
    settingsStoragePathName: 'Путь к заметке записей',
    settingsStoragePathDesc: 'Markdown-файл для сохранения событий, заметок и задач с панели. Создаётся автоматически при отсутствии.',
    settingsScheduleHeadingName: 'Заголовок расписания',
    settingsScheduleHeadingDesc: 'Заголовок 3-го уровня (###) внутри даты (## YYYY-MM-DD) для событий.',
    settingsMemoHeadingName: 'Заголовок заметок',
    settingsMemoHeadingDesc: 'Заголовок 3-го уровня (###) внутри даты (## YYYY-MM-DD) для быстрых заметок.',
    settingsTaskHeadingName: 'Заголовок задач',
    settingsTaskHeadingDesc: 'Заголовок 3-го уровня (###) внутри даты (## YYYY-MM-DD) для задач.',
    settingsTasksHeading: 'Задачи и дедлайны',
    settingsTaskScopeName: 'Область поиска задач',
    settingsTaskScopeDesc: 'Выберите, в каких заметках искать открытые чекбоксы.',
    settingsTaskScopeVault: 'Всё хранилище (кроме исключённых папок)',
    settingsTaskScopeFolders: 'Только заметка записей и указанные папки',
    settingsTaskFoldersName: 'Папки с задачами',
    settingsTaskFoldersDesc: 'Папки для сканирования в ограниченном режиме (по одной на строку или через запятую).',
    settingsExcludedFoldersName: 'Исключённые папки',
    settingsExcludedFoldersDesc: 'Папки, пропускаемые при сканировании (по одной на строку или через запятую).',
    settingsDeadlineDaysName: 'Горизонт дедлайнов (дней)',
    settingsDeadlineDaysDesc: 'На сколько дней вперёд показывать дедлайны (1–90).',
    settingsDeadlineKeywordsName: 'Ключевые слова дедлайнов в расписании',
    settingsDeadlineKeywordsDesc: 'Слова через запятую или с новой строки, помечающие строку расписания как дедлайн.',
    settingsExcludeCommentName: 'Комментарий исключения раздела',
    settingsExcludeCommentDesc: 'Поместите этот комментарий сразу под заголовком, чтобы исключить чек-листы внутри него.',
    settingsDisplayHeading: 'Отображение',
    settingsSortScheduleName: 'Сортировать расписание по времени',
    settingsSortScheduleDesc: 'Сначала события на весь день, затем записи по времени начала.',
    settingsFooterHintName: 'Показывать подсказку внизу',
    settingsFooterHintDesc: 'Отображать напоминание о некликабельном тексте в нижней части панели.',
    settingsSupportHeading: 'Поддержать разработку',
    settingsSupportName: 'Нравится плагин?',
    settingsSupportDesc: 'Плагин бесплатный и с открытым исходным кодом. Вы можете поддержать его развитие по ссылке ниже.',
    settingsSupportBtn: 'Поддержать разработчика',
  },
  ja: {
    pluginTitle: "Todays Home",
    ribbonTitle: "Todays Home を開く",
    cmdOpen: 'ホームを開く',
    cmdAddEvent: '予定を追加',
    cmdAddMemo: 'メモを追加',
    cmdAddTask: 'タスクを追加',
    cmdOpenStorage: '記録ノートを開く',
    cmdTryDemo: 'デモを試す',
    demoBtn: 'デモを試す',
    demoInviteTitle: '朝の計画を30秒で試せます',
    demoInviteDesc: 'サンプルデータで優先タスク・空き時間・完了操作を体験できます。実ノートや設定は変わりません。',
    demoBannerLabel: 'サンプルを表示中',
    demoBannerDesc: '予定追加・完了・取り消しはメモリ内だけで再現され、終了時に破棄されます。',
    demoExitBtn: '終了',
    demoSourceTitle: path => `サンプルノート: ${path}`,
    demoSourceNote: 'メモリ内のサンプルMarkdownです。実際のVaultノートは変更されません。',
    demoViewTitle: 'Todays Home — サンプル',
    prevDayTitle: '前の日',
    nextDayTitle: '次の日',
    backToToday: '今日へ',
    backToTodayTitle: '今日の日付に戻る',
    loading: '読み込み中…',
    refreshTitle: '再読み込み',
    settingsTitle: 'プラグイン設定',
    settingsLabel: '設定',
    statSchedule: '予定',
    statDeadlines: '締切',
    statOverdue: '期限切れ',
    statTasks: '未完了',
    statMemos: 'メモ',
    statDone: '完了',
    statDoneTitle: '記録ノートのこの日のタスクセクションを開く',
    scrollTo: label => `「${label}」へスクロール`,
    btnAddEvent: '予定を追加',
    btnAddMemo: 'メモを追加',
    btnAddTask: 'タスクを追加',
    sectionSchedule: '今日の予定',
    sectionDeadlines: days => `${days}日以内の締切`,
    sectionTasks: '未完了タスク',
    sectionMemos: '今日のメモ',
    sectionScheduleForDay: date => `予定 · ${date}`,
    sectionMemosForDay: date => `メモ · ${date}`,
    openScheduleBtn: '予定を開く',
    openScheduleTitle: '今日の予定セクションを開く',
    openScheduleForDayTitle: date => `${date} の予定セクションを開く`,
    openMemoBtn: 'メモを開く',
    openMemoTitle: '今日のメモセクションを開く',
    openMemoForDayTitle: date => `${date} のメモセクションを開く`,
    emptySchedule: '今日の予定はありません。',
    emptyScheduleForDay: 'この日の予定はありません。',
    emptyDeadlines: days => `${days}日以内の締切はありません。`,
    emptyTasks: '未完了タスクはありません。',
    emptyMemos: '今日のメモはありません。',
    emptyMemosForDay: 'この日のメモはありません。',
    allDay: '終日',
    notePill: 'メモ',
    inProgress: '進行中',
    nextUp: '次',
    deadlineBadge: '締切',
    taskKind: 'タスク',
    overdueDays: n => `${n}日超過`,
    todayLabel: '今日',
    tomorrowLabel: '明日',
    inDays: n => `あと${n}日`,
    viewModeAria: 'タスク表示順',
    modeGrouped: 'ノート別',
    modeDue: '期限順',
    filterAria: 'タスク絞り込み',
    filterAll: 'すべて',
    filterOverdue: '期限切れ',
    filterToday: '今日期限',
    briefTitle: '今日の要点',
    briefPreview: 'この日の要点',
    freeSlots: '作業時間の候補',
    slotAction: 'この時間に予定を追加',
    filterWeek: '今週中',
    filterMine: '自分の担当',
    filterWaiting: '返信待ち',
    filterDelegated: '他担当',
    filterFollow: '要再確認',
    modalStatus: '担当・状態',
    modalFollow: '再確認日（任意）',
    btnDecision: '決定を記録',
    modalDecision: '決めたこと',
    modalReason: '理由',
    noticeDecision: '決定と理由をメモに保存しました。',
    btnPromote: 'このメモからタスクを作成',
    noticeDuplicate: '同じタスクが記録ノートにあります。',
    settingsBrief: '今日の要点を表示',
    settingsBriefDesc: '優先項目と空き時間を各3件まで表示します。開始時刻だけの予定は締切を除き30分として扱います。',
    workHours: '作業時間帯',
    workHoursDesc: '同じ日の開始と終了を 09:00-18:00 の形式で指定します。',
    minGap: '候補の最短時間（分）',
    buffer: '予定の前後に確保する時間（分）',
    filterDue: '期限あり',
    taskSearchPlaceholder: 'タスクを検索…',
    taskSearchClearTitle: '検索をクリア',
    emptyFilteredTasks: '条件に一致するタスクはありません。',
    clearFiltersBtn: '絞り込みを解除',
    groupOverdue: '期限切れ',
    groupDated: '期限あり',
    openNoteBtn: 'ノート',
    openCompactBtn: '開く',
    openGenericTitle: label => `${label}を開く（Cmd/Ctrl+クリックで新規タブ）`,
    openLineTitle: (path, heading, line) => `${path}${heading}（${line}行目）を開く（Cmd/Ctrl+クリックで新規タブ）`,
    openPathTitle: (path, heading) => `${path}${heading} を開く（Cmd/Ctrl+クリックで新規タブ）`,
    completeTaskAria: text => `タスクを完了: ${text}`,
    unreadableWarning: count => `読み込めなかったノートが ${count} 件あります。`,
    loadError: '一覧を表示できませんでした。',
    retryBtn: '再読み込み',
    updatedAt: time => `更新 ${time}`,
    footerHint: '本文は誤タップ防止のため非リンクです（元ノートは ↗ ボタンで開きます）',
    noticeTaskConflict: '元ノートの内容が変わっていたため更新できませんでした。右端のボタンから元ノートを開いて確認してください。',
    toastCompleted: summary => `完了: ${summary}`,
    toastUndo: '元に戻す',
    noticeTaskRestored: 'タスクを未完了に戻しました。',
    noticeTaskRestoreFailed: '元に戻せませんでした。元ノートを確認してください。',
    noticeStorageOpenFailed: '記録ノートを開けませんでした。',
    noticeHomeOpenFailed: 'ホームノートを開けませんでした。',
    modalAddEventTitle: '予定を追加',
    modalEventLabel: '予定',
    modalEventPlaceholder: '打ち合わせ・予定・締切イベントを入力…',
    modalDateLabel: '日付',
    modalTimeLabel: '時刻（任意）',
    modalTimePlaceholder: '例: 09:00-10:30、14:00（空欄なら終日）',
    modalAllDayToggle: '終日',
    modalDeadlineToggle: '締切としてマークする',
    deadlineTagText: '締切',
    modalAddMemoTitle: 'メモを追加',
    modalAddTaskTitle: 'タスクを追加',
    modalMemoLabel: 'メモ',
    modalTaskLabel: 'タスク',
    modalMemoPlaceholder: '思いついたことや連絡事項を入力…',
    modalTaskPlaceholder: 'やることを入力…',
    modalDueLabel: '期限（任意）',
    presetToday: '今日',
    presetTomorrow: '明日',
    preset3Days: '3日後',
    preset1Week: '1週間後',
    presetClear: 'クリア',
    btnCancel: 'キャンセル',
    btnSave: '保存',
    noticeSavedEvent: '予定を保存しました。',
    noticeSavedMemo: 'メモを保存しました。',
    noticeSavedTask: 'タスクを保存しました。',
    noticeSaveFailed: '保存できませんでした。入力内容を確認して再試行してください。',
    settingsQuickSetup: 'クイック設定',
    settingsLanguageName: '表示言語',
    settingsLanguageDesc: 'ダッシュボードと設定画面の表示言語を選びます。',
    settingsLanguageAuto: '自動（Obsidianの言語に追従）',
    settingsLanguageEn: 'English',
    settingsLanguageZh: '简体中文（中国語）',
    settingsLanguageDe: 'Deutsch（ドイツ語）',
    settingsLanguageRu: 'Русский（ロシア語）',
    settingsLanguageJa: '日本語',
    settingsPresetName: '言語プリセットを適用',
    settingsPresetDesc: 'ノートパスと見出し名を一括設定します。',
    settingsPresetApplyBtn: '適用',
    settingsPresetLabels: {
      en: 'English',
      zh: '简体中文',
      de: 'Deutsch',
      ru: 'Русский',
      ja: '日本語',
    },
    settingsPresetApplied: name => `プリセット「${name}」を適用しました。`,
    settingsGeneralHeading: 'ホーム・保存先ノート',
    settingsHomePathName: 'ホームノートのパス',
    settingsHomePathDesc: 'リボンやコマンドで開くノートです。未作成の場合は自動作成します。',
    settingsStoragePathName: '記録ノートのパス',
    settingsStoragePathDesc: 'ダッシュボードから追加した予定・メモ・タスクを保存するMarkdownノートです。未作成の場合は自動作成します。',
    settingsScheduleHeadingName: '予定の見出し名',
    settingsScheduleHeadingDesc: '日付セクション（## YYYY-MM-DD）配下で予定を保存・読み取りする ### 見出し名です。',
    settingsMemoHeadingName: 'メモの見出し名',
    settingsMemoHeadingDesc: '日付セクション（## YYYY-MM-DD）配下でメモを保存・読み取りする ### 見出し名です。',
    settingsTaskHeadingName: 'タスクの見出し名',
    settingsTaskHeadingDesc: '日付セクション（## YYYY-MM-DD）配下でタスクを保存する ### 見出し名です。',
    settingsTasksHeading: 'タスク・締切の集計',
    settingsTaskScopeName: 'タスクの集計範囲',
    settingsTaskScopeDesc: '未完了タスクを収集する対象範囲を選びます。',
    settingsTaskScopeVault: 'Vault全体（除外フォルダを除く）',
    settingsTaskScopeFolders: '記録ノートと指定フォルダのみ',
    settingsTaskFoldersName: 'タスク対象フォルダ',
    settingsTaskFoldersDesc: '集計範囲が「指定フォルダのみ」のときにスキャンするフォルダ（改行またはカンマ区切り）。',
    settingsExcludedFoldersName: '除外フォルダ',
    settingsExcludedFoldersDesc: '集計から除外するフォルダ（改行またはカンマ区切り）。',
    settingsDeadlineDaysName: '締切の表示日数',
    settingsDeadlineDaysDesc: '「締切」セクションに表示する今日からの日数（1〜90日）。',
    settingsDeadlineKeywordsName: '予定の締切検出キーワード',
    settingsDeadlineKeywordsDesc: '予定行を締切として検出するキーワード（カンマまたは改行区切り）。',
    settingsExcludeCommentName: 'セクション除外コメント',
    settingsExcludeCommentDesc: '見出しの直下にこのコメントを置くと、配下のチェックリストを集計から除外します。',
    settingsDisplayHeading: '表示',
    settingsSortScheduleName: '予定を時刻順に並べ替える',
    settingsSortScheduleDesc: '終日予定を先頭に、時刻付き予定を早い順で表示します。',
    settingsFooterHintName: 'フッターのヒントを表示',
    settingsFooterHintDesc: 'ダッシュボード下部に本文非リンクの案内を表示します。',
    settingsSupportHeading: '開発を支援',
    settingsSupportName: 'このプラグインが役立ちましたか？',
    settingsSupportDesc: '本プラグインは無料で公開しています。開発・保守の支援リンクから応援いただけます。',
    settingsSupportBtn: '開発者を支援する',
  },
};

const DEMO_CONTENT = {
  en: {
    projectNotePath: 'Proposal.md',
    projectHeading: 'Launch plan',
    event1: '09:00-10:00 Team standup',
    event2: '11:00-12:00 Client sync',
    memo1: 'Share revised timeline after the client sync',
    taskToday: 'Finish proposal',
    taskWaiting: 'Confirm budget numbers #waiting',
    taskTomorrow: 'Send meeting notes',
  },
  zh: {
    projectNotePath: '提案方案.md',
    projectHeading: '发布计划',
    event1: '09:00-10:00 晨会',
    event2: '11:00-12:00 客户同步会',
    memo1: '客户会后分享更新后的时间表',
    taskToday: '完成提案',
    taskWaiting: '确认预算细节 #waiting',
    taskTomorrow: '发送会议纪要',
  },
  de: {
    projectNotePath: 'Angebot.md',
    projectHeading: 'Startplan',
    event1: '09:00-10:00 Team-Standup',
    event2: '11:00-12:00 Kundentermin',
    memo1: 'Aktualisierten Zeitplan nach dem Kundentermin teilen',
    taskToday: 'Angebot fertigstellen',
    taskWaiting: 'Budgetzahlen bestätigen #waiting',
    taskTomorrow: 'Besprechungsnotizen senden',
  },
  ru: {
    projectNotePath: 'Предложение.md',
    projectHeading: 'План запуска',
    event1: '09:00-10:00 Утренний стендап',
    event2: '11:00-12:00 Встреча с клиентом',
    memo1: 'Отправить обновлённый график после встречи',
    taskToday: 'Доработать предложение',
    taskWaiting: 'Подтвердить бюджет #waiting',
    taskTomorrow: 'Отправить итоги встречи',
  },
  ja: {
    projectNotePath: '提案書.md',
    projectHeading: '提案準備',
    event1: '09:00-10:00 朝の打ち合わせ',
    event2: '11:00-12:00 進行確認会議',
    memo1: '会議の後に改訂スケジュールを共有する',
    taskToday: '提案書を仕上げる',
    taskWaiting: '見積条件の返信を確認する #返信待ち',
    taskTomorrow: '議事録を送る',
  },
};

function renderIcon(el, name) {
  if (typeof setIcon === 'function') setIcon(el, name);
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pad2(num) {
  return String(num).padStart(2, '0');
}

function resolveLocale(languageSetting) {
  if (SUPPORTED_LOCALES.includes(languageSetting)) return languageSetting;
  let detected = '';
  try {
    if (typeof getLanguage === 'function') {
      detected = getLanguage() || '';
    }
  } catch {
    detected = '';
  }
  if (!detected && typeof navigator !== 'undefined') {
    detected = navigator.language || '';
  }
  const normalized = detected.toLowerCase();
  if (normalized.startsWith('zh')) return 'zh';
  if (normalized.startsWith('de')) return 'de';
  if (normalized.startsWith('ru')) return 'ru';
  if (normalized.startsWith('ja')) return 'ja';
  return 'en';
}

function nowPartsLocal(now = new Date()) {
  const year = now.getFullYear();
  const month = pad2(now.getMonth() + 1);
  const date = pad2(now.getDate());
  const hours = now.getHours();
  const minutes = now.getMinutes();
  return {
    day: `${year}-${month}-${date}`,
    timeText: `${pad2(hours)}:${pad2(minutes)}`,
    minutes: hours * 60 + minutes,
  };
}

function todayLocal(now = new Date()) {
  return nowPartsLocal(now).day;
}

function addDays(day, offset) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * DATE_MILLISECONDS).toISOString().slice(0, 10);
}

function diffDays(fromDay, toDay) {
  return Math.round((Date.parse(`${toDay}T00:00:00Z`) - Date.parse(`${fromDay}T00:00:00Z`)) / DATE_MILLISECONDS);
}

function isValidIsoDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const ts = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(ts)) return false;
  return new Date(ts).toISOString().slice(0, 10) === iso;
}

function weekdayLabel(day, locale) {
  const index = new Date(Date.parse(`${day}T00:00:00Z`)).getUTCDay();
  const table = WEEKDAYS[locale] ?? WEEKDAYS.en;
  return table[index];
}

function formatFullDate(day, locale) {
  const wd = weekdayLabel(day, locale);
  return (locale === 'ja' || locale === 'zh') ? `${day}（${wd}）` : `${day} (${wd})`;
}

function formatShortDate(day, referenceDay, locale) {
  const base = day.slice(0, 4) === referenceDay.slice(0, 4) ? day.slice(5) : day;
  const wd = weekdayLabel(day, locale);
  return (locale === 'ja' || locale === 'zh') ? `${base}（${wd}）` : `${base} (${wd})`;
}

function formatCompactDate(day, referenceDay = day) {
  return day.slice(0, 4) === referenceDay.slice(0, 4) ? day.slice(5) : day;
}

function deadlineMeta(targetDay, today, t) {
  const diff = diffDays(today, targetDay);
  if (diff < 0) return { label: t.overdueDays(Math.abs(diff)), tone: 'overdue', diff };
  if (diff === 0) return { label: t.todayLabel, tone: 'today', diff };
  if (diff === 1) return { label: t.tomorrowLabel, tone: 'soon', diff };
  if (diff === 2) return { label: t.inDays(2), tone: 'soon', diff };
  if (diff <= 7) return { label: t.inDays(diff), tone: 'upcoming', diff };
  return { label: formatCompactDate(targetDay, today), tone: 'later', diff };
}

function parseListSetting(raw) {
  return String(raw ?? '')
    .split(/[\n,、]+/)
    .map(item => item.trim())
    .filter(Boolean);
}

function normalizeFolderSetting(raw) {
  const cleaned = String(raw ?? '').trim().replace(/^\/+|\/+$/g, '');
  if (!cleaned) return '';
  return normalizePath(cleaned);
}

function normalizeNotePath(raw, fallback) {
  const trimmed = String(raw ?? '').trim() || fallback;
  const withExt = /\.md$/i.test(trimmed) ? trimmed : `${trimmed}.md`;
  return normalizePath(withExt);
}

function compileDeadlineRegex(keywordsSetting) {
  const keywords = parseListSetting(keywordsSetting);
  if (!keywords.length) return null;
  return new RegExp(keywords.map(escapeRegExp).join('|'), 'i');
}

function isPathInFolder(path, folder) {
  if (!folder) return false;
  const p = path.toLowerCase();
  const f = folder.toLowerCase();
  return p === f || p.startsWith(`${f}/`);
}

function buildRuntimeConfig(settings, locale) {
  const taskFolders = parseListSetting(settings.taskFolders).map(normalizeFolderSetting).filter(Boolean);
  const excludedFolders = parseListSetting(settings.excludedFolders).map(normalizeFolderSetting).filter(Boolean);
  const deadlineKeywords = parseListSetting(settings.deadlineKeywords);
  const deadlineRegex = compileDeadlineRegex(settings.deadlineKeywords);
  const deadlineWindowDays = Math.min(90, Math.max(1, Number.parseInt(settings.deadlineWindowDays, 10) || 7));
  const scheduleHeading = String(settings.scheduleHeading ?? '').trim() || DEFAULT_SETTINGS.scheduleHeading;
  const memoHeading = String(settings.memoHeading ?? '').trim() || DEFAULT_SETTINGS.memoHeading;
  const taskHeading = String(settings.taskHeading ?? '').trim() || DEFAULT_SETTINGS.taskHeading;
  const excludeComment = String(settings.excludeComment ?? '').trim();
  const homeNotePath = normalizeNotePath(settings.homeNotePath, DEFAULT_SETTINGS.homeNotePath);
  const storageNotePath = normalizeNotePath(settings.storageNotePath, DEFAULT_SETTINGS.storageNotePath);
  const parseKey = [storageNotePath.toLowerCase(), scheduleHeading.toLowerCase(), memoHeading.toLowerCase(), excludeComment].join('\0');

  return {
    locale,
    t: MESSAGES[locale],
    taskScope: settings.taskScope === 'folders' ? 'folders' : 'vault',
    taskFolders,
    excludedFolders,
    deadlineWindowDays,
    deadlineKeywords,
    deadlineRegex,
    scheduleHeading,
    memoHeading,
    taskHeading,
    excludeComment,
    homeNotePath,
    storageNotePath,
    sortScheduleByTime: settings.sortScheduleByTime !== false,
    showFooterHint: settings.showFooterHint !== false,
    showBrief: settings.showBrief !== false,
    workHours: parseWorkHours(settings.workHours) ?? parseWorkHours(DEFAULT_SETTINGS.workHours),
    minGap: validMinutes(settings.minGap, 1, 1440) ?? DEFAULT_SETTINGS.minGap,
    buffer: validMinutes(settings.buffer, 0, 180) ?? DEFAULT_SETTINGS.buffer,
    parseKey,
  };
}

function isStoragePath(path, config) {
  return normalizePath(path).toLowerCase() === config.storageNotePath.toLowerCase();
}

function isExcludedPath(path, config) {
  const normalized = normalizePath(path);
  if (normalized.toLowerCase() === config.homeNotePath.toLowerCase()) return true;
  if (isStoragePath(normalized, config)) return false;
  return config.excludedFolders.some(folder => isPathInFolder(normalized, folder));
}

function isScanSourcePath(path, config) {
  const normalized = normalizePath(path);
  if (isStoragePath(normalized, config)) return true;
  if (isExcludedPath(normalized, config)) return false;
  if (config.taskScope === 'vault') return true;
  return config.taskFolders.some(folder => isPathInFolder(normalized, folder));
}

function hasClosingFrontmatter(lines) {
  if (!/^\uFEFF?---\s*$/.test(lines[0] ?? '')) return false;
  for (let i = 1; i < lines.length; i++) {
    if (/^(?:---|\.\.\.)\s*$/.test(lines[i])) return true;
  }
  return false;
}

function visibleLines(lines) {
  let frontmatter = hasClosingFrontmatter(lines);
  let fence = null;
  return lines.map((line, index) => {
    if (frontmatter) {
      if (index > 0 && /^(?:---|\.\.\.)\s*$/.test(line)) frontmatter = false;
      return '';
    }
    const marker = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) {
        fence = null;
      }
      return '';
    }
    if (marker) {
      fence = marker[1];
      return '';
    }
    return line;
  });
}

function headingOf(line) {
  return /^\s{0,3}(#{1,6})[ \t]+(.+?)\s*#*\s*$/.exec(line);
}

function extractDateFromHeading(text) {
  const match = DATE_HEADING_RE.exec(text.trim());
  if (!match) return null;
  return isValidIsoDate(match[1]) ? match[1] : null;
}

function findTaskDeadlineMatch(text) {
  const matcher = new RegExp(TASK_DEADLINE_RE.source, 'gi');
  for (const match of String(text ?? '').matchAll(matcher)) {
    const iso = match[1] ?? match[2];
    if (iso && isValidIsoDate(iso)) {
      return { iso, index: match.index, length: match[0].length };
    }
  }
  return null;
}

function taskDeadline(text) {
  return findTaskDeadlineMatch(text)?.iso ?? null;
}

function wikiLinkLabel(target, alias) {
  if (alias) return alias.trim();
  const [rawPath, rawHeading] = target.split('#');
  const noteName = rawPath ? rawPath.split('/').pop().replace(/\.md$/i, '') : '';
  if (noteName && rawHeading) return `${noteName} › ${rawHeading}`;
  if (rawHeading) return `#${rawHeading}`;
  return noteName || target;
}

function stripMarkdown(text) {
  return String(text ?? '')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => wikiLinkLabel(target, alias))
    .replace(/\[([^\]\n]+)\]\((?:https?:\/\/|mailto:)[^)\s]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*|`([^`]+)`/g, (_, bold, code) => bold ?? code)
    .trim();
}

function renderRichText(container, text) {
  let lastIndex = 0;
  const matcher = new RegExp(INLINE_TOKEN_RE.source, 'g');
  for (const match of text.matchAll(matcher)) {
    const start = match.index;
    if (start > lastIndex) {
      container.appendChild(container.ownerDocument.createTextNode(text.slice(lastIndex, start)));
    }
    const token = match[0];
    if (token.startsWith('[[')) {
      const inner = token.slice(2, -2);
      const pipe = inner.indexOf('|');
      const target = pipe >= 0 ? inner.slice(0, pipe) : inner;
      const alias = pipe >= 0 ? inner.slice(pipe + 1) : '';
      container.createSpan({ text: wikiLinkLabel(target, alias), cls: 'todays-home-ref' });
    } else if (token.startsWith('**')) {
      const strongEl = container.createEl('strong');
      renderRichText(strongEl, token.slice(2, -2));
    } else if (token.startsWith('`')) {
      container.createEl('code', { text: token.slice(1, -1), cls: 'todays-home-code' });
    } else if (token.startsWith('[')) {
      const close = token.indexOf('](');
      const label = close > 1 ? token.slice(1, close) : token;
      container.createSpan({ text: label, cls: 'todays-home-ref' });
    }
    lastIndex = start + token.length;
  }
  if (lastIndex < text.length) {
    container.appendChild(container.ownerDocument.createTextNode(text.slice(lastIndex)));
  }
}

function parseClockMinutes(hourStr, minStr) {
  const hour = Number(hourStr);
  const minute = Number(minStr);
  if (minute < 0 || minute > 59) return null;
  if (hour === 24 && minute === 0) return 24 * 60;
  if (hour < 0 || hour > 23) return null;
  return hour * 60 + minute;
}

function parseScheduleText(text, t) {
  const trimmed = text.trim();
  const allday = /^(?:終日|全天|all[\s-]?day|ganztägig|ganztags|весь\s+день)(?:\s+|　+|[:：]\s*)(.+)$/i.exec(trimmed);
  if (allday) {
    return { kind: 'allday', badge: t.allDay, body: allday[1].trim(), startMin: null, endMin: null };
  }
  const range = /^(\d{1,2}):(\d{2})\s*[-–—〜~]\s*(\d{1,2}):(\d{2})(?:\s+|　+)(.+)$/.exec(trimmed);
  if (range) {
    const startMin = parseClockMinutes(range[1], range[2]);
    const endMin = parseClockMinutes(range[3], range[4]);
    if (startMin !== null && endMin !== null) {
      const start = `${range[1].padStart(2, '0')}:${range[2]}`;
      const end = `${range[3].padStart(2, '0')}:${range[4]}`;
      return { kind: 'range', badge: `${start}–${end}`, body: range[5].trim(), startMin, endMin };
    }
  }
  const point = /^(\d{1,2}):(\d{2})(?:\s+|　+)(.+)$/.exec(trimmed);
  if (point) {
    const startMin = parseClockMinutes(point[1], point[2]);
    if (startMin !== null) {
      const start = `${point[1].padStart(2, '0')}:${point[2]}`;
      return { kind: 'point', badge: start, body: point[3].trim(), startMin, endMin: null };
    }
  }
  return { kind: 'none', badge: '', body: trimmed, startMin: null, endMin: null };
}

function parseWorkHours(value) {
  const parts = /^(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim());
  if (!parts) return null;
  const start = parseClockMinutes(parts[1], parts[2]);
  const end = parseClockMinutes(parts[3], parts[4]);
  return start !== null && end !== null && start < end ? { start, end } : null;
}

function validMinutes(value, min, max) {
  if (!/^\d+$/.test(String(value))) return null;
  const minutes = Number(value);
  return minutes >= min && minutes <= max ? minutes : null;
}

function formatTime(minutes) {
  return `${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`;
}

// Include adjacent dates so overnight events and buffers across midnight block time.
function busyIntervals(entries, activeDay, config) {
  const intervals = [];
  const first = addDays(activeDay, -1);
  const last = addDays(activeDay, 1);
  for (const entry of entries) {
    if (entry.day < first || entry.day > last) continue;
    const event = parseScheduleText(entry.text, config.t);
    if (event.startMin === null) continue;
    const start = event.startMin + 1440 * diffDays(activeDay, entry.day);
    let duration = 30;
    if (event.kind === 'range') {
      duration = event.endMin - event.startMin;
      if (duration < 0) duration += 1440;
    } else if (config.deadlineRegex?.test(entry.text)) {
      continue;
    }
    intervals.push([start - config.buffer, start + duration + config.buffer]);
  }
  return intervals.sort((a, b) => a[0] - b[0]);
}

function focusSlots(intervals, config, nowMinutes = 0) {
  const { start, end } = config.workHours;
  let cursor = Math.max(start, 15 * Math.ceil(nowMinutes / 15));
  const slots = [];
  for (const [from, until] of [...intervals, [end, end]]) {
    const stop = Math.min(from, end);
    if (stop - cursor >= config.minGap) slots.push(`${formatTime(cursor)}–${formatTime(stop)}`);
    cursor = Math.max(cursor, until);
    if (cursor >= end || slots.length === 3) break;
  }
  return slots;
}

function taskStatus(text) {
  // Only standalone tags count. Ignore examples in code spans and link targets.
  const plain = text.replace(/`[^`]*`|\[\[[^\]]*\]\]|\]\([^)]*\)/g, ' ');
  const date = /(?:^|[\s(·])follow-up\s*[:：]\s*(\d{4}-\d{2}-\d{2})(?!\d)/i.exec(plain)?.[1];
  const followUp = date && isValidIsoDate(date) ? date : null;
  const waiting = /(?:^|\s)#(?:waiting|返信待ち|承認待ち)(?=$|[\s.,;:!?、。)）])/i.test(plain);
  const delegated = /(?:^|\s)#(?:delegated|他担当)(?=$|[\s.,;:!?、。)）])/i.test(plain);
  const owner = delegated ? 'delegated' : (waiting || followUp ? 'waiting' : 'mine');
  return { owner, followUp };
}

// Keep links, code spans and richer tracking formats intact when hiding our own markers.
function withoutStatus(text, followUp) {
  return text.replace(/`[^`]*`|\[\[[^\]]*\]\]|\[[^\]]*\]\([^)]*\)|(?:^|\s)#(?:waiting|delegated|返信待ち|承認待ち|他担当)(?=\s|$)|\(follow-up: \d{4}-\d{2}-\d{2}\)/gi, token => {
    if (token.trim().startsWith('#') || token.toLowerCase() === `(follow-up: ${followUp})`) return '';
    return token;
  }).trim();
}

function memoDraft(text) {
  const due = taskDeadline(text);
  const status = taskStatus(text);
  const body = cleanTaskBody({ text, due });
  const title = status.owner === 'mine' ? body : withoutStatus(body, status.followUp);
  return { text: sanitizeSingleLine(title), due, ...status, fromMemo: true };
}

function taskFilters(tasks, today, t) {
  const sunday = addDays(today, (7 - new Date(today + 'T00:00:00Z').getUTCDay()) % 7);
  const filters = [{ key: 'all', label: t.filterAll, count: tasks.length }];
  const add = (key, label, matches, tone) => {
    const count = tasks.filter(matches).length;
    if (count) filters.push({ key, label, matches, count, tone });
  };
  add('overdue', t.filterOverdue, task => task.due && task.due < today, 'danger');
  add('today', t.filterToday, task => task.due === today, 'warn');
  add('week', t.filterWeek, task => task.due >= today && task.due <= sunday);
  add('due', t.filterDue, task => Boolean(task.due));
  if (tasks.some(task => task.owner !== 'mine')) {
    add('mine', t.filterMine, task => task.owner === 'mine');
    add('waiting', t.filterWaiting, task => task.owner === 'waiting');
    add('delegated', t.filterDelegated, task => task.owner === 'delegated');
    add('follow', t.filterFollow, task => task.followUp && task.followUp <= today, 'warn');
  }
  return filters;
}

// Tasks are already in due-date order. Other days never inherit today's backlog.
function dailyPriorities(schedule, tasks, activeDay, today, horizon) {
  const deadlines = schedule.filter(event => event.isDeadline).sort(compareScheduleEntries);
  const own = tasks.filter(task => task.owner === 'mine');
  const due = own.filter(task => task.due === activeDay || (activeDay === today && task.due && task.due < today));
  const inbox = own.filter(task => !task.due && task.day === activeDay);
  const end = addDays(today, Math.min(7, horizon));
  const upcoming = activeDay === today ? own.filter(task => task.due > today && task.due <= end) : [];
  const seen = new Set();
  return [...deadlines, ...due, ...inbox, ...upcoming].filter(entry => {
    const id = `${entry.path}\0${entry.line}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).slice(0, 3);
}

function sanitizeSingleLine(value) {
  return String(value ?? '').replace(/\r?\n+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

function scheduleSortRank(parsed) {
  if (parsed.kind === 'allday') return 0;
  if (parsed.kind === 'range' || parsed.kind === 'point') return 1;
  return 2;
}

function compareScheduleEntries(left, right) {
  const rankDiff = scheduleSortRank(left.parsed) - scheduleSortRank(right.parsed);
  if (rankDiff !== 0) return rankDiff;
  const startDiff = (left.parsed.startMin ?? 9999) - (right.parsed.startMin ?? 9999);
  if (startDiff !== 0) return startDiff;
  const endDiff = (left.parsed.endMin ?? left.parsed.startMin ?? 9999) - (right.parsed.endMin ?? right.parsed.startMin ?? 9999);
  if (endDiff !== 0) return endDiff;
  return left.line - right.line;
}

function scheduleState(parsed, nowMinutes, isDeadline, dayRelation = 0) {
  if (dayRelation < 0) return parsed.kind === 'range' && !isDeadline ? 'past' : 'upcoming';
  if (dayRelation > 0) return 'upcoming';
  if (parsed.kind !== 'range') return 'upcoming';
  if (parsed.endMin < parsed.startMin) {
    return nowMinutes >= parsed.startMin ? 'current' : 'upcoming';
  }
  if (parsed.endMin === parsed.startMin) {
    if (nowMinutes === parsed.startMin) return 'current';
    return nowMinutes > parsed.startMin && !isDeadline ? 'past' : 'upcoming';
  }
  if (nowMinutes >= parsed.startMin && nowMinutes < parsed.endMin) return 'current';
  if (nowMinutes >= parsed.endMin && !isDeadline) return 'past';
  return 'upcoming';
}

function findNextScheduleIndex(entries, states, nowMinutes, dayRelation) {
  if (dayRelation !== 0) return -1;
  if (states.includes('current')) return -1;
  let bestIndex = -1;
  let bestStart = Infinity;
  for (let i = 0; i < entries.length; i++) {
    const { kind, startMin } = entries[i].parsed;
    if ((kind !== 'range' && kind !== 'point') || startMin === null) continue;
    if (startMin > nowMinutes && startMin < bestStart) {
      bestStart = startMin;
      bestIndex = i;
    }
  }
  return bestIndex;
}

function noteBasename(path) {
  return path.split('/').pop().replace(/\.md$/i, '');
}

function buildDisplayNames(paths) {
  const counts = new Map();
  for (const path of paths) {
    const base = noteBasename(path);
    counts.set(base, (counts.get(base) ?? 0) + 1);
  }
  const map = new Map();
  for (const path of paths) {
    const base = noteBasename(path);
    if ((counts.get(base) ?? 0) > 1) {
      map.set(path, path.replace(/\.md$/i, ''));
    } else {
      map.set(path, base);
    }
  }
  return map;
}

function sourceInfo(entry, today, displayNames) {
  if (entry.kind === 'schedule' && entry.day) {
    return {
      key: entry.path,
      label: formatCompactDate(entry.day, today),
      shortLabel: formatCompactDate(entry.day, today),
    };
  }
  const name = displayNames?.get(entry.path) ?? noteBasename(entry.path);
  return {
    key: entry.path,
    label: name,
    shortLabel: name,
  };
}

function cleanTaskBody(entry) {
  if (!entry.due) return entry.text;
  const found = findTaskDeadlineMatch(entry.text);
  if (!found) return entry.text;
  const without = entry.text.slice(0, found.index) + entry.text.slice(found.index + found.length);
  const cleaned = without
    .replace(/\(\s*\)|（\s*）/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned || entry.text;
}

function sameHeading(actual, target) {
  return actual.trim().toLowerCase() === target.trim().toLowerCase();
}

function readNote(path, content, config) {
  const isStorage = isStoragePath(path, config);
  const schedule = [];
  const tasks = [];
  const memos = [];
  const daySections = {};
  const doneByDay = {};
  let heading = '';
  let currentDay = null;
  let currentSubSection = '';
  let excludedLevel = 0;

  const rawLines = content.split(/\r?\n/);
  const lines = visibleLines(rawLines);

  for (const [index, line] of lines.entries()) {
    const title = headingOf(line);
    if (title) {
      const level = title[1].length;
      if (level <= excludedLevel) excludedLevel = 0;
      if (config.excludeComment && !excludedLevel && lines[index + 1]?.trim() === config.excludeComment) {
        excludedLevel = level;
      }
      heading = title[2];

      if (isStorage) {
        if (level === 2) {
          const parsedDay = extractDateFromHeading(heading);
          currentDay = parsedDay;
          currentSubSection = '';
          if (parsedDay && !daySections[parsedDay]) {
            daySections[parsedDay] = { line: index, sections: {} };
          }
        } else if (level === 3 && currentDay) {
          currentSubSection = heading;
          const key = heading.trim().toLowerCase();
          if (daySections[currentDay] && daySections[currentDay].sections[key] === undefined) {
            daySections[currentDay].sections[key] = index;
          }
        } else if (level < 2) {
          currentDay = null;
          currentSubSection = '';
        }
      }
      continue;
    }

    const task = /^\s*(?:[-*+]|\d+[.)])\s+\[ \]\s+(\S.*)$/.exec(line);
    if (task && !excludedLevel) {
      const rawLine = rawLines[index];
      tasks.push({
        kind: 'task',
        text: task[1].trim(),
        due: taskDeadline(task[1]),
        ...taskStatus(task[1]),
        path,
        heading: isStorage && currentDay ? `${currentDay}${currentSubSection ? ` › ${currentSubSection}` : ''}` : heading,
        day: isStorage ? currentDay : null,
        line: index,
        rawLine,
        doneLine: rawLine.replace(TASK_LINE_RE, '$1x$2'),
      });
    } else if (isStorage && currentDay && !excludedLevel
      && !sameHeading(currentSubSection, config.scheduleHeading)
      && /^\s*(?:[-*+]|\d+[.)])\s+\[[xX]\]\s+\S/.test(line)) {
      doneByDay[currentDay] = (doneByDay[currentDay] ?? 0) + 1;
    }

    if (isStorage && currentDay && !excludedLevel && sameHeading(currentSubSection, config.scheduleHeading)) {
      const event = line.trim().replace(/^[-*+](?:\s+|$)/, '').replace(/^\[[ xX]\]\s*/, '');
      if (event && !/^([-*_])\1{2,}$/.test(event) && !/^<!--.*-->$/.test(event)) {
        schedule.push({
          kind: 'schedule',
          text: event,
          path,
          heading: `${currentDay} › ${currentSubSection}`,
          day: currentDay,
          line: index,
        });
      }
    }

    if (isStorage && currentDay && !excludedLevel && sameHeading(currentSubSection, config.memoHeading)) {
      const trimmed = line.trim();
      if (!trimmed || /^([-*_])\1{2,}$/.test(trimmed) || /^<!--.*-->$/.test(trimmed)) continue;
      const leadingSpaces = (/^(\s*)/.exec(line)?.[1] ?? '').replace(/\t/g, '  ').length;
      const bullet = /^[-*+]\s+(.*)$/.exec(trimmed);
      const body = (bullet ? bullet[1] : trimmed).trim();
      if (!body || /^\[ \]$/.test(body)) continue;
      memos.push({
        kind: 'memo',
        text: body,
        path,
        heading: `${currentDay} › ${currentSubSection}`,
        day: currentDay,
        line: index,
        indent: bullet ? Math.min(2, Math.floor(leadingSpaces / 2)) : 0,
      });
    }
  }

  return { path, isStorage, schedule, tasks, memos, daySections, doneByDay };
}

function lineStarts(content) {
  return [0, ...Array.from(content.matchAll(/\r?\n/g), match => match.index + match[0].length)];
}

function buildDayBlock(day, subHeading, entry, newline) {
  return [`## ${day}`, '', `### ${subHeading}`, entry, ''].join(newline);
}

function captureToStorageEdit(content, day, subHeading, entry, config) {
  const newline = content.includes('\r\n') ? '\r\n' : '\n';
  const lines = content.split(/\r?\n/);
  const starts = lineStarts(content);
  const headings = visibleLines(lines).map(headingOf);

  // Locate ## YYYY-MM-DD section
  let dayStart = -1;
  let dayEnd = lines.length;
  let firstH2 = -1;
  for (let i = 0; i < headings.length; i++) {
    const h = headings[i];
    if (!h) continue;
    const level = h[1].length;
    if (level === 2 && firstH2 === -1) firstH2 = i;
    if (dayStart !== -1 && level <= 2) {
      dayEnd = i;
      break;
    }
    if (dayStart === -1 && level === 2 && extractDateFromHeading(h[2]) === day) {
      dayStart = i;
    }
  }

  // Date section does not exist yet: insert in reverse-chronological order (newest date on top)
  if (dayStart === -1) {
    const block = buildDayBlock(day, subHeading, entry, newline);
    let insertLine = -1;
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      if (!h || h[1].length !== 2) continue;
      const existingDay = extractDateFromHeading(h[2]);
      if (existingDay && existingDay < day) {
        insertLine = i;
        break;
      }
    }
    if (insertLine !== -1) {
      return { start: starts[insertLine], end: starts[insertLine], text: `${block}${newline}` };
    }
    if (firstH2 !== -1) {
      const end = content.length;
      const prefix = content.endsWith('\n') ? newline : newline + newline;
      return { start: end, end, text: `${prefix}${block}` };
    }
    const end = content.length;
    const prefix = end === 0 ? '' : content.endsWith('\n') ? newline : newline + newline;
    return { start: end, end, text: `${prefix}${block}` };
  }

  // Locate ### subHeading within [dayStart + 1, dayEnd)
  let subIndex = -1;
  for (let i = dayStart + 1; i < dayEnd; i++) {
    const h = headings[i];
    if (h && h[1].length === 3 && sameHeading(h[2], subHeading)) {
      subIndex = i;
      break;
    }
  }

  if (subIndex === -1) {
    // Keep canonical order: Schedule -> Notes -> Tasks
    const order = [config.scheduleHeading, config.memoHeading, config.taskHeading].map(s => s.trim().toLowerCase());
    const targetRank = order.indexOf(subHeading.trim().toLowerCase());
    let insertBefore = -1;
    if (targetRank >= 0) {
      for (let i = dayStart + 1; i < dayEnd; i++) {
        const h = headings[i];
        if (!h || h[1].length !== 3) continue;
        const rank = order.indexOf(h[2].trim().toLowerCase());
        if (rank > targetRank) {
          insertBefore = i;
          break;
        }
      }
    }
    if (insertBefore !== -1) {
      return {
        start: starts[insertBefore],
        end: starts[insertBefore],
        text: [`### ${subHeading}`, entry, '', ''].join(newline),
      };
    }
    const insertPos = dayEnd < lines.length ? starts[dayEnd] : content.length;
    const prefix = insertPos === content.length
      ? (content.endsWith('\n') ? newline : newline + newline)
      : '';
    const suffix = dayEnd < lines.length ? newline : '';
    return {
      start: insertPos,
      end: insertPos,
      text: `${prefix}### ${subHeading}${newline}${entry}${newline}${suffix}`,
    };
  }

  // Insert at the top of existing ### subHeading section
  let insertAt = subIndex + 1;
  while (insertAt < dayEnd && !lines[insertAt].trim()) insertAt++;
  if (insertAt === dayEnd) {
    const targetLine = subIndex + 1;
    if (targetLine < dayEnd) {
      const endPos = dayEnd < lines.length ? starts[dayEnd] : content.length;
      const trail = dayEnd < lines.length ? newline : '';
      return { start: starts[targetLine], end: endPos, text: `${entry}${newline}${trail}` };
    }
    const endPos = dayEnd < lines.length ? starts[dayEnd] : content.length;
    const prefix = endPos === content.length && !content.endsWith('\n') ? newline : '';
    const trail = dayEnd < lines.length ? newline : '';
    return { start: endPos, end: endPos, text: `${prefix}${entry}${newline}${trail}` };
  }
  if (headings[insertAt]) {
    const targetLine = subIndex + 1;
    return {
      start: starts[targetLine],
      end: starts[insertAt],
      text: `${entry}${newline}${newline}`,
    };
  }
  const placeholder = /^\s*[-*+]\s+\[ \]\s*$/.test(lines[insertAt]);
  return {
    start: starts[insertAt],
    end: starts[insertAt + Number(placeholder)] ?? content.length,
    text: `${entry}${newline}`,
  };
}

function withStorageCapture(content, day, subHeading, entry, config) {
  const { start, end, text } = captureToStorageEdit(content, day, subHeading, entry, config);
  return content.slice(0, start) + text + content.slice(end);
}

function taskToggleEdit(content, entry, completed) {
  const expected = completed ? entry.rawLine : entry.doneLine;
  const replacement = completed ? entry.doneLine : entry.rawLine;
  if (!expected || !replacement || expected === replacement) return null;

  const rawLines = content.split(/\r?\n/);
  const visible = visibleLines(rawLines);
  let targetIndex = -1;

  if (Number.isInteger(entry.line) && visible[entry.line] === expected && rawLines[entry.line] === expected) {
    targetIndex = entry.line;
  } else {
    const matches = [];
    for (let i = 0; i < rawLines.length; i++) {
      if (visible[i] === expected && rawLines[i] === expected) matches.push(i);
    }
    if (matches.length === 1) targetIndex = matches[0];
  }
  if (targetIndex === -1) return null;

  const starts = lineStarts(content);
  const start = starts[targetIndex];
  const end = start + rawLines[targetIndex].length;
  return { start, end, text: replacement, line: targetIndex };
}

function compareTasksByDue(left, right, locale) {
  return (left.due ?? '9999-99-99').localeCompare(right.due ?? '9999-99-99')
    || left.path.localeCompare(right.path, locale)
    || left.line - right.line;
}

function groupTasks(tasks, today, displayNames, locale, t) {
  const overdue = [];
  const dated = [];
  const byNote = new Map();

  for (const task of tasks) {
    if (task.due && task.due < today) {
      overdue.push(task);
    } else if (task.due) {
      dated.push(task);
    } else {
      const list = byNote.get(task.path) ?? [];
      list.push(task);
      byNote.set(task.path, list);
    }
  }

  const groups = [];
  if (overdue.length) {
    groups.push({
      id: 'overdue',
      title: t.groupOverdue,
      tone: 'overdue',
      showSourceBadge: true,
      showHeadingLabels: false,
      items: overdue.sort((a, b) => compareTasksByDue(a, b, locale)),
    });
  }
  if (dated.length) {
    groups.push({
      id: 'dated',
      title: t.groupDated,
      tone: 'dated',
      showSourceBadge: true,
      showHeadingLabels: false,
      items: dated.sort((a, b) => compareTasksByDue(a, b, locale)),
    });
  }

  const sortedPaths = Array.from(byNote.keys()).sort((a, b) => {
    const na = displayNames.get(a) ?? noteBasename(a);
    const nb = displayNames.get(b) ?? noteBasename(b);
    return na.localeCompare(nb, locale);
  });
  for (const path of sortedPaths) {
    const items = byNote.get(path).sort((a, b) => a.line - b.line);
    groups.push({
      id: path,
      title: displayNames.get(path) ?? noteBasename(path),
      path,
      tone: 'project',
      showSourceBadge: false,
      showHeadingLabels: true,
      items,
    });
  }
  return groups;
}

function formatEventEntry(config, { text, time, isDeadline }) {
  const { t } = config;
  const cleanText = sanitizeSingleLine(text);
  if (!cleanText) return null;
  const cleanTime = sanitizeSingleLine(time).replace(/：/g, ':');
  const prefix = cleanTime ? cleanTime : t.allDay;
  const hasDeadlineKw = Boolean(config.deadlineRegex && config.deadlineRegex.test(cleanText));
  let suffix = '';
  if (isDeadline && !hasDeadlineKw) {
    const tagMatches = !config.deadlineRegex || config.deadlineRegex.test(t.deadlineTagText);
    const fallbackKw = tagMatches ? t.deadlineTagText : (config.deadlineKeywords[0] ?? t.deadlineTagText);
    suffix = fallbackKw ? ` (${fallbackKw})` : '';
  }
  return `- ${prefix} ${cleanText}${suffix}`;
}

function formatTaskEntry(text, due, options = {}) {
  const cleanText = sanitizeSingleLine(text);
  if (!cleanText) return null;
  const validDue = due && isValidIsoDate(due) ? due : '';
  const parts = [cleanText];
  const status = taskStatus(cleanText);
  if (status.owner === 'mine' && options.owner === 'waiting') parts.push('#waiting');
  if (status.owner !== 'delegated' && options.owner === 'delegated') parts.push('#delegated');
  if (['waiting', 'delegated'].includes(options.owner) && !status.followUp && isValidIsoDate(options.followUp)) {
    parts.push(`(follow-up: ${options.followUp})`);
  }
  if (validDue && !taskDeadline(cleanText)) parts.push(`📅 ${validDue}`);
  return `- [ ] ${parts.join(' ')}`;
}

function buildDemoConfig(baseConfig) {
  const locale = SUPPORTED_LOCALES.includes(baseConfig.locale) ? baseConfig.locale : 'en';
  const preset = PRESETS[locale] ?? PRESETS.en;
  return {
    ...baseConfig,
    locale,
    t: MESSAGES[locale],
    storageNotePath: normalizeNotePath(preset.storageNotePath, DEFAULT_SETTINGS.storageNotePath),
    scheduleHeading: preset.scheduleHeading,
    memoHeading: preset.memoHeading,
    taskHeading: preset.taskHeading,
    taskScope: 'vault',
    taskFolders: [],
    excludedFolders: [],
    deadlineWindowDays: 7,
    deadlineKeywords: parseListSetting(DEFAULT_DEADLINE_KEYWORDS),
    deadlineRegex: compileDeadlineRegex(DEFAULT_DEADLINE_KEYWORDS),
    excludeComment: preset.excludeComment,
    sortScheduleByTime: true,
    showBrief: true,
    workHours: { ...DEMO_WORK_HOURS },
    minGap: DEMO_MIN_GAP,
    buffer: DEMO_BUFFER,
    parseKey: `demo:${locale}`,
  };
}

function buildDemoFiles(demoConfig, today) {
  const content = DEMO_CONTENT[demoConfig.locale] ?? DEMO_CONTENT.en;
  const tomorrow = addDays(today, 1);
  const storageContent = [
    `## ${today}`,
    '',
    `### ${demoConfig.scheduleHeading}`,
    `- ${content.event1}`,
    `- ${content.event2}`,
    '',
    `### ${demoConfig.memoHeading}`,
    `- ${content.memo1}`,
    '',
    `### ${demoConfig.taskHeading}`,
    `- [ ] ${content.taskTomorrow} 📅 ${tomorrow}`,
    '',
  ].join('\n');
  const projectContent = [
    `## ${content.projectHeading}`,
    '',
    `- [ ] ${content.taskToday} 📅 ${today}`,
    `- [ ] ${content.taskWaiting} (follow-up: ${today})`,
    '',
  ].join('\n');
  const files = new Map();
  files.set(demoConfig.storageNotePath, storageContent);
  files.set(normalizePath(content.projectNotePath), projectContent);
  return files;
}

class DemoSession {
  constructor(baseConfig, today = todayLocal(), clockMinutes = DEMO_CLOCK_MINUTES) {
    this.day = isValidIsoDate(today) ? today : todayLocal();
    this.clockMinutes = clockMinutes;
    this.config = buildDemoConfig(baseConfig);
    this.files = buildDemoFiles(this.config, this.day);
  }

  readNotes() {
    const notes = [];
    for (const [path, content] of this.files.entries()) {
      notes.push(readNote(path, content, this.config));
    }
    return notes;
  }

  writeStorageEntry(day, heading, entry, preventDuplicate = false) {
    const path = this.config.storageNotePath;
    const current = this.files.get(path) ?? '';
    if (preventDuplicate) {
      const existing = readNote(path, current, this.config).tasks;
      const candidate = entry.slice('- [ ] '.length);
      if (existing.some(task => sanitizeSingleLine(task.text) === candidate)) return false;
    }
    const updated = withStorageCapture(current, day, heading, entry, this.config);
    this.files.set(path, updated);
    return true;
  }

  captureEvent({ day, text, time, isDeadline }) {
    const entry = formatEventEntry(this.config, { text, time, isDeadline });
    if (!entry) return false;
    const eventDay = day && isValidIsoDate(day) ? day : this.day;
    return this.writeStorageEntry(eventDay, this.config.scheduleHeading, entry);
  }

  capture(kind, text, due, targetDay = null, options = {}) {
    const cleanText = sanitizeSingleLine(text);
    if (!cleanText) return false;
    const isMemo = kind === 'memo';
    const heading = isMemo ? this.config.memoHeading : this.config.taskHeading;
    const effectiveDay = targetDay && isValidIsoDate(targetDay) ? targetDay : this.day;
    if (isMemo) return this.writeStorageEntry(effectiveDay, heading, `- ${cleanText}`);
    const entry = formatTaskEntry(cleanText, due, options);
    if (!entry) return false;
    return this.writeStorageEntry(effectiveDay, heading, entry, options.fromMemo);
  }

  toggleTask(entry, completed) {
    const content = this.files.get(entry.path);
    if (typeof content !== 'string') return false;
    const edit = taskToggleEdit(content, entry, completed);
    if (!edit) return false;
    this.files.set(entry.path, content.slice(0, edit.start) + edit.text + content.slice(edit.end));
    entry.line = edit.line;
    return true;
  }
}

function buildDashboardState(notes, { config, day, activeDay, updatedAt, storageUnavailable = false, unreadable = 0 }) {
  const { t, locale } = config;
  const end = addDays(day, config.deadlineWindowDays);
  const upcomingSchedule = [];
  const rawSelectedSchedule = [];
  const tasks = [];
  const selectedMemos = [];
  let storageNote = null;

  for (const note of notes) {
    if (!note) continue;
    if (note.isStorage) {
      storageNote = note;
      for (const event of note.schedule) {
        if (event.day >= day && event.day <= end) upcomingSchedule.push(event);
        if (event.day === activeDay) rawSelectedSchedule.push(event);
      }
      for (const memo of note.memos) {
        if (memo.day === activeDay) selectedMemos.push(memo);
      }
    }
    for (const task of note.tasks) {
      tasks.push(task);
    }
  }

  const selectedSchedule = rawSelectedSchedule.map(event => ({
    ...event,
    parsed: parseScheduleText(event.text, t),
    isDeadline: Boolean(config.deadlineRegex && config.deadlineRegex.test(event.text)),
  }));
  if (config.sortScheduleByTime) {
    selectedSchedule.sort(compareScheduleEntries);
  }

  const byDate = (left, right) => {
    const ld = left.due ?? left.day;
    const rd = right.due ?? right.day;
    if (ld !== rd) return ld.localeCompare(rd);
    const lt = left.kind === 'schedule' ? (parseScheduleText(left.text, t).startMin ?? 9999) : 9999;
    const rt = right.kind === 'schedule' ? (parseScheduleText(right.text, t).startMin ?? 9999) : 9999;
    return lt - rt || left.line - right.line;
  };

  const scheduleDeadlines = config.deadlineRegex
    ? upcomingSchedule.filter(event => config.deadlineRegex.test(event.text))
    : [];
  const deadlines = scheduleDeadlines
    .concat(tasks.filter(task => task.due && task.due >= day && task.due <= end))
    .sort(byDate);

  tasks.sort((a, b) => compareTasksByDue(a, b, locale));

  const taskPaths = new Set(tasks.map(task => task.path));
  const displayNames = buildDisplayNames(taskPaths);
  const selectedDoneCount = storageNote?.doneByDay?.[activeDay] ?? 0;

  return {
    config,
    day,
    activeDay,
    updatedAt,
    intervals: config.showBrief && activeDay >= day
      ? busyIntervals(storageNote?.schedule ?? [], activeDay, config) : [],
    storageUnavailable: !storageNote && storageUnavailable,
    storageNote,
    selectedSchedule,
    deadlines,
    tasks,
    selectedMemos,
    selectedDoneCount,
    displayNames,
    unreadable,
  };
}

class DemoSourceModal extends Modal {
  constructor(app, path, content, targetLine, t) {
    super(app);
    this.path = path;
    this.content = content;
    this.targetLine = targetLine;
    this.t = t;
  }

  onOpen() {
    this.setTitle(this.t.demoSourceTitle(this.path));
    this.contentEl.createEl('p', { text: this.t.demoSourceNote, cls: 'todays-home-demo-source-note' });
    const pre = this.contentEl.createDiv({ cls: 'todays-home-demo-source' });
    const lines = String(this.content ?? '').split(/\r?\n/);
    lines.forEach((line, index) => {
      const row = pre.createDiv({
        cls: `todays-home-demo-source-line${index === this.targetLine ? ' is-target' : ''}`,
      });
      row.createSpan({ text: String(index + 1), cls: 'todays-home-demo-line-no' });
      row.createEl('code', { text: line || ' ' });
    });
  }

  onClose() {
    this.contentEl.empty();
  }
}

class CaptureModal extends Modal {
  constructor(app, plugin, kind, targetDay = null, draft = {}, demoContext = null) {
    super(app);
    this.plugin = plugin;
    this.kind = kind;
    this.draft = draft;
    this.demoContext = demoContext;
    this.targetDay = targetDay && isValidIsoDate(targetDay) ? targetDay : null;
  }

  onOpen() {
    const demoSession = this.demoContext?.session ?? null;
    const config = demoSession ? demoSession.config : this.plugin.getRuntimeConfig();
    const { t } = config;
    const isEvent = this.kind === 'event';
    const isMemo = this.kind === 'memo';
    const isDecision = this.kind === 'decision';
    const today = demoSession ? demoSession.day : todayLocal();
    const effectiveDay = this.targetDay ?? today;
    const baseTitle = isDecision ? t.btnDecision
      : isEvent ? t.modalAddEventTitle : (isMemo ? t.modalAddMemoTitle : t.modalAddTaskTitle);
    const modalTitle = !isEvent && effectiveDay !== today
      ? `${baseTitle} · ${formatCompactDate(effectiveDay, today)}`
      : baseTitle;

    this.setTitle(modalTitle);
    const form = this.contentEl.createEl('form', { cls: 'todays-home-capture' });

    const label = form.createEl('label', {
      text: isDecision ? t.modalDecision : isEvent ? t.modalEventLabel : (isMemo ? t.modalMemoLabel : t.modalTaskLabel),
    });
    const input = label.createEl('input', {
      type: 'text',
      attr: {
        placeholder: isDecision ? '' : isEvent
          ? t.modalEventPlaceholder
          : (isMemo ? t.modalMemoPlaceholder : t.modalTaskPlaceholder),
      },
    });
    input.required = true;
    input.enterKeyHint = 'done';
    input.value = this.draft.text ?? '';

    let reasonInput = null;
    let ownerInput = null;
    let followInput = null;
    if (isDecision) {
      const reason = form.createEl('label', { text: t.modalReason });
      reasonInput = reason.createEl('input', { type: 'text' });
      reasonInput.required = true;
    }

    let dateInput = null;
    let timeInput = null;
    let allDayCheckbox = null;
    let deadlineCheckbox = null;

    if (isEvent) {
      const dateLabel = form.createEl('label', { text: t.modalDateLabel });
      dateInput = dateLabel.createEl('input', { type: 'date' });
      dateInput.value = effectiveDay;
      dateInput.required = true;

      const presets = form.createDiv({ cls: 'todays-home-date-presets' });
      const options = [
        { label: t.presetToday, value: today },
        { label: t.presetTomorrow, value: addDays(today, 1) },
        { label: t.preset3Days, value: addDays(today, 3) },
        { label: t.preset1Week, value: addDays(today, 7) },
      ];
      for (const opt of options) {
        const btn = presets.createEl('button', {
          text: opt.label,
          type: 'button',
          cls: 'todays-home-preset-btn',
        });
        btn.addEventListener('click', () => {
          dateInput.value = opt.value;
          input.focus();
        });
      }

      const allDayRow = form.createEl('label', { cls: 'todays-home-check-option' });
      allDayCheckbox = allDayRow.createEl('input', { type: 'checkbox' });
      allDayRow.createSpan({ text: t.modalAllDayToggle });

      const timeLabel = form.createEl('label', { text: t.modalTimeLabel });
      timeInput = timeLabel.createEl('input', {
        type: 'text',
        attr: { placeholder: t.modalTimePlaceholder },
      });

      timeInput.value = this.draft.time ?? '';
      let savedTimeValue = '';
      allDayCheckbox.addEventListener('change', () => {
        if (allDayCheckbox.checked) {
          savedTimeValue = timeInput.value;
          timeInput.value = '';
          timeInput.disabled = true;
        } else {
          timeInput.disabled = false;
          timeInput.value = savedTimeValue;
          timeInput.focus();
        }
      });

      const deadlineRow = form.createEl('label', { cls: 'todays-home-check-option' });
      deadlineCheckbox = deadlineRow.createEl('input', { type: 'checkbox' });
      deadlineRow.createSpan({ text: t.modalDeadlineToggle });
    }

    if (this.kind === 'task') {
      const dateLabel = form.createEl('label', { text: t.modalDueLabel });
      dateInput = dateLabel.createEl('input', { type: 'date' });
      dateInput.value = this.draft.due ?? '';
      const presets = form.createDiv({ cls: 'todays-home-date-presets' });
      const options = [
        { label: t.presetToday, value: today },
        { label: t.presetTomorrow, value: addDays(today, 1) },
        { label: t.preset3Days, value: addDays(today, 3) },
        { label: t.preset1Week, value: addDays(today, 7) },
        { label: t.presetClear, value: '' },
      ];
      for (const opt of options) {
        const btn = presets.createEl('button', {
          text: opt.label,
          type: 'button',
          cls: 'todays-home-preset-btn',
        });
        btn.addEventListener('click', () => {
          dateInput.value = opt.value;
          input.focus();
        });
      }

      const owner = form.createEl('label', { text: t.modalStatus });
      ownerInput = owner.createEl('select', { cls: 'dropdown' });
      for (const [value, text] of [['mine', t.filterMine], ['waiting', t.filterWaiting], ['delegated', t.filterDelegated]]) {
        ownerInput.createEl('option', { attr: { value }, text });
      }
      ownerInput.value = this.draft.owner ?? 'mine';
      const follow = form.createEl('label', { text: t.modalFollow });
      followInput = follow.createEl('input', { type: 'date' });
      followInput.value = this.draft.followUp ?? '';
      const syncOwner = () => { follow.hidden = ownerInput.value === 'mine'; };
      ownerInput.addEventListener('change', syncOwner);
      syncOwner();
    }

    const buttons = form.createDiv({ cls: 'modal-button-container' });
    const cancel = buttons.createEl('button', { text: t.btnCancel, type: 'button' });
    cancel.addEventListener('click', () => this.close());
    const save = buttons.createEl('button', { text: t.btnSave, cls: 'mod-cta', type: 'submit' });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const value = sanitizeSingleLine(input.value);
      const reason = sanitizeSingleLine(reasonInput?.value);
      if (!value || save.disabled || (isDecision && !reason)) return;
      save.disabled = true;
      try {
        if (demoSession) {
          if (this.demoContext.view.demo !== demoSession) {
            this.close();
            return;
          }
          if (isEvent) {
            const eventDay = dateInput?.value && isValidIsoDate(dateInput.value) ? dateInput.value : effectiveDay;
            demoSession.captureEvent({
              day: eventDay,
              text: value,
              time: allDayCheckbox?.checked ? '' : (timeInput?.value?.trim() ?? ''),
              isDeadline: Boolean(deadlineCheckbox?.checked),
            });
            await this.demoContext.view.refresh();
            this.close();
            new Notice(t.noticeSavedEvent);
          } else if (isDecision) {
            demoSession.capture('memo', `#decision **${value}** — ${t.modalReason}: ${reason}`, null, effectiveDay);
            await this.demoContext.view.refresh();
            this.close();
            new Notice(t.noticeDecision);
          } else {
            const saved = demoSession.capture(this.kind, value, dateInput?.value, effectiveDay, {
              owner: ownerInput?.value,
              followUp: followInput?.value,
              fromMemo: this.draft.fromMemo,
            });
            if (saved === false) {
              new Notice(t.noticeDuplicate);
              save.disabled = false;
              return;
            }
            await this.demoContext.view.refresh();
            this.close();
            new Notice(isMemo ? t.noticeSavedMemo : t.noticeSavedTask);
          }
          return;
        }
        if (isEvent) {
          const eventDay = dateInput?.value && isValidIsoDate(dateInput.value) ? dateInput.value : effectiveDay;
          await this.plugin.captureEvent({
            day: eventDay,
            text: value,
            time: allDayCheckbox?.checked ? '' : (timeInput?.value?.trim() ?? ''),
            isDeadline: Boolean(deadlineCheckbox?.checked),
          });
          this.close();
          new Notice(t.noticeSavedEvent);
        } else if (isDecision) {
          await this.plugin.capture('memo', `#decision **${value}** — ${t.modalReason}: ${reason}`, null, effectiveDay);
          this.close();
          new Notice(t.noticeDecision);
        } else {
          const saved = await this.plugin.capture(this.kind, value, dateInput?.value, effectiveDay, {
            owner: ownerInput?.value,
            followUp: followInput?.value,
            fromMemo: this.draft.fromMemo,
          });
          if (saved === false) {
            new Notice(t.noticeDuplicate);
            save.disabled = false;
            return;
          }
          this.close();
          new Notice(isMemo ? t.noticeSavedMemo : t.noticeSavedTask);
        }
      } catch (error) {
        console.error("Todays Home: failed to save entry", error);
        new Notice(t.noticeSaveFailed);
        save.disabled = false;
      }
    });
    input.focus();
  }

  onClose() {
    this.contentEl.empty();
  }
}

class TodaysHomeView extends MarkdownRenderChild {
  constructor(container, plugin, sourcePath, options = {}) {
    super(container);
    this.plugin = plugin;
    this.app = plugin.app;
    this.sourcePath = sourcePath;
    this.notes = new Map();
    this.revision = 0;
    this.state = null;
    this.selectedDay = null;
    this.taskFilter = 'all';
    this.taskQuery = '';
    this.taskMode = plugin.getSavedTaskMode();
    this.collapsedGroups = new Set(plugin.getSavedCollapsedGroups());
    this.sectionEls = {};
    this.timer = null;
    this.standaloneDemo = Boolean(options.standaloneDemo);
    this.onExitDemo = typeof options.onExitDemo === 'function' ? options.onExitDemo : null;
    this.savedRealUi = null;
    this.demo = options.startInDemo ? new DemoSession(plugin.getRuntimeConfig(), todayLocal()) : null;
  }

  getActiveDay(today = this.day ?? (this.demo ? this.demo.day : todayLocal())) {
    return this.selectedDay && isValidIsoDate(this.selectedDay) ? this.selectedDay : today;
  }

  shiftDay(offset) {
    const today = this.demo ? this.demo.day : todayLocal();
    const next = addDays(this.getActiveDay(today), offset);
    this.selectedDay = next === today ? null : next;
    this.refresh();
  }

  goToToday() {
    if (this.selectedDay === null) return;
    this.selectedDay = null;
    this.refresh();
  }

  persistUiState() {
    if (this.demo) return;
    this.plugin.saveUiState(this.taskMode, Array.from(this.collapsedGroups));
  }

  openCapture(kind, targetDay = null, draft = {}) {
    const demoContext = this.demo ? { session: this.demo, view: this } : null;
    this.plugin.openCapture(kind, targetDay, draft, demoContext);
  }

  enterDemo(today = todayLocal()) {
    if (!this.demo) {
      this.savedRealUi = {
        selectedDay: this.selectedDay,
        taskFilter: this.taskFilter,
        taskQuery: this.taskQuery,
        taskMode: this.taskMode,
        collapsedGroups: new Set(this.collapsedGroups),
      };
    }
    this.demo = new DemoSession(this.plugin.getRuntimeConfig(), today);
    this.selectedDay = null;
    this.taskFilter = 'all';
    this.taskQuery = '';
    this.taskMode = 'grouped';
    this.collapsedGroups = new Set();
    return this.refresh();
  }

  exitDemo() {
    if (!this.demo) return;
    this.demo = null;
    if (this.standaloneDemo) {
      this.onExitDemo?.();
      return;
    }
    if (this.savedRealUi) {
      this.selectedDay = this.savedRealUi.selectedDay;
      this.taskFilter = this.savedRealUi.taskFilter;
      this.taskQuery = this.savedRealUi.taskQuery;
      this.taskMode = this.savedRealUi.taskMode;
      this.collapsedGroups = new Set(this.savedRealUi.collapsedGroups);
      this.savedRealUi = null;
    }
    return this.refresh(true);
  }

  onload() {
    this.plugin.attachDashboardView(this);
    const { t } = this.demo ? this.demo.config : this.plugin.getRuntimeConfig();
    this.root = this.containerEl.createDiv({ cls: 'todays-home' });
    this.root.createEl('p', { text: t.loading, cls: 'todays-home-status' });

    const { vault } = this.app;
    const isMarkdownPath = path => typeof path === 'string' && path.toLowerCase().endsWith('.md');
    const changed = path => {
      this.notes.delete(path);
      if (this.demo) return;
      if (!isMarkdownPath(path)) return;
      const config = this.plugin.getRuntimeConfig();
      if (!isScanSourcePath(path, config)) return;
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.refresh(), 150);
    };

    for (const event of ['create', 'modify', 'delete']) {
      this.registerEvent(vault.on(event, file => changed(file.path)));
    }
    this.registerEvent(vault.on('rename', (file, oldPath) => {
      changed(oldPath);
      changed(file.path);
    }));

    const tick = () => {
      if (this.demo) return;
      const now = nowPartsLocal();
      if (this.day !== now.day) {
        if (this.selectedDay === now.day) this.selectedDay = null;
        this.refresh();
      } else if (this.state && this.lastMinute !== now.minutes) {
        const activeEl = this.root?.ownerDocument?.activeElement;
        if (activeEl && activeEl.classList?.contains('todays-home-search-input')) return;
        const slotsChanged = this.state.config.showBrief && Math.ceil(this.lastMinute / 15) !== Math.ceil(now.minutes / 15);
        this.lastMinute = now.minutes;
        if (this.state.activeDay === this.state.day
          && (slotsChanged || this.state.selectedSchedule.some(ev => ev.parsed.kind === 'range' || ev.parsed.kind === 'point'))) {
          this.render();
        }
      }
    };
    this.registerDomEvent(window, 'focus', tick);
    this.registerInterval(window.setInterval(tick, 30_000));
    this.refresh();
  }

  onunload() {
    window.clearTimeout(this.timer);
    this.revision++;
    this.plugin.detachDashboardView(this);
  }

  async refresh(forceReload = false) {
    const revision = ++this.revision;
    if (this.demo) {
      const config = this.demo.config;
      const day = this.day = this.demo.day;
      const activeDay = this.getActiveDay(day);
      if (activeDay === day) this.selectedDay = null;
      this.lastMinute = this.demo.clockMinutes;
      this.state = buildDashboardState(this.demo.readNotes(), {
        config,
        day,
        activeDay,
        updatedAt: formatTime(this.demo.clockMinutes),
        storageUnavailable: false,
        unreadable: 0,
      });
      this.render();
      return;
    }

    if (forceReload) this.notes.clear();

    const config = this.plugin.getRuntimeConfig();
    const { t } = config;
    const now = nowPartsLocal();
    const day = this.day = now.day;
    const activeDay = this.getActiveDay(day);
    if (activeDay === day) this.selectedDay = null;
    this.lastMinute = now.minutes;
    const { vault } = this.app;
    let unreadable = 0;

    const files = vault.getMarkdownFiles().filter(file => isScanSourcePath(file.path, config));

    try {
      const parsedNotes = [];

      for (let offset = 0; offset < files.length; offset += 32) {
        const notes = await Promise.all(files.slice(offset, offset + 32).map(async file => {
          const openView = this.plugin.findOpenSourceView(file.path);
          const cached = this.notes.get(file.path);
          if (openView) {
            const liveContent = openView.editor.getValue();
            if (cached?.liveContent === liveContent && cached.configKey === config.parseKey) {
              return cached.note;
            }
            const note = readNote(file.path, liveContent, config);
            if (revision === this.revision) {
              this.notes.set(file.path, { liveContent, configKey: config.parseKey, note });
            }
            return note;
          }
          const { mtime, size } = file.stat;
          if (cached && cached.liveContent === undefined
            && cached.mtime === mtime && cached.size === size
            && cached.configKey === config.parseKey) {
            return cached.note;
          }
          try {
            const note = readNote(file.path, await vault.cachedRead(file), config);
            if (revision === this.revision) {
              this.notes.set(file.path, { mtime, size, configKey: config.parseKey, note });
            }
            return note;
          } catch {
            unreadable++;
            return null;
          }
        }));
        if (revision !== this.revision) return;
        parsedNotes.push(...notes);
      }

      this.state = buildDashboardState(parsedNotes, {
        config,
        day,
        activeDay,
        updatedAt: now.timeText,
        storageUnavailable: files.some(file => isStoragePath(file.path, config)),
        unreadable,
      });
      this.render();
    } catch (error) {
      if (revision !== this.revision) return;
      console.error("Todays Home: failed to read notes", error);
      this.root.empty();
      const box = this.root.createDiv({ cls: 'todays-home-error' });
      box.createEl('p', { text: t.loadError });
      box.createEl('button', { text: t.retryBtn }).addEventListener('click', () => this.refresh(true));
    }
  }

  createJumpButton(parent, options) {
    const {
      label,
      title,
      cls = '',
      onOpen,
      icon = 'arrow-up-right',
    } = options;
    const { t } = this.state.config;
    const btn = parent.createEl('button', {
      type: 'button',
      cls: `todays-home-jump ${cls}`.trim(),
      attr: {
        'aria-label': title || t.openGenericTitle(label),
        title: title || t.openGenericTitle(label),
      },
    });
    if (label) btn.createSpan({ text: label, cls: 'todays-home-jump-label' });
    const iconEl = btn.createSpan({ cls: 'todays-home-jump-icon', attr: { 'aria-hidden': 'true' } });
    renderIcon(iconEl, icon);
    btn.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      onOpen(event.metaKey || event.ctrlKey);
    });
    btn.addEventListener('auxclick', event => {
      if (event.button !== 1) return;
      event.preventDefault();
      event.stopPropagation();
      onOpen(true);
    });
    return btn;
  }

  createActionButton(parent, { text, icon, cls = '', title, onClick }) {
    const btn = parent.createEl('button', {
      type: 'button',
      cls: `todays-home-action-btn ${cls}`.trim(),
      attr: title ? { title, 'aria-label': title } : {},
    });
    if (icon) {
      const iconEl = btn.createSpan({ cls: 'todays-home-btn-icon', attr: { 'aria-hidden': 'true' } });
      renderIcon(iconEl, icon);
    }
    if (text) btn.createSpan({ text });
    btn.addEventListener('click', event => onClick(event));
    return btn;
  }

  openDemoSource(path, line = null) {
    if (!this.demo) return;
    const content = this.demo.files.get(path) ?? '';
    new DemoSourceModal(this.app, path, content, line, this.demo.config.t).open();
  }

  async openEntry(entry, newLeaf = false) {
    if (this.demo) {
      this.openDemoSource(entry.path, Number.isInteger(entry.line) ? entry.line : null);
      return;
    }
    const file = this.app.vault.getFileByPath(entry.path);
    if (file instanceof TFile && Number.isInteger(entry.line)) {
      await this.app.workspace.getLeaf(newLeaf).openFile(file, {
        active: true,
        eState: { line: entry.line },
      });
      return;
    }
    const link = entry.path + (entry.heading ? `#${stripMarkdown(entry.heading)}` : '');
    this.app.workspace.openLinkText(link, this.sourcePath, newLeaf);
  }

  async openFileAtLine(path, line, newLeaf = false) {
    if (this.demo) {
      this.openDemoSource(path, Number.isInteger(line) ? line : null);
      return;
    }
    const file = this.app.vault.getFileByPath(path);
    if (file instanceof TFile) {
      const opts = Number.isInteger(line) ? { active: true, eState: { line } } : { active: true };
      await this.app.workspace.getLeaf(newLeaf).openFile(file, opts);
      return;
    }
    this.app.workspace.openLinkText(path, this.sourcePath, newLeaf);
  }

  async openStorageSection(sectionName, newLeaf = false) {
    const storageNote = this.state?.storageNote;
    const targetDay = this.state?.activeDay ?? this.state?.day ?? (this.demo ? this.demo.day : todayLocal());
    if (storageNote) {
      const dayInfo = storageNote.daySections[targetDay];
      if (dayInfo) {
        const key = sectionName.trim().toLowerCase();
        const targetLine = dayInfo.sections[key] ?? dayInfo.line ?? null;
        await this.openFileAtLine(storageNote.path, targetLine, newLeaf);
        return;
      }
      await this.openFileAtLine(storageNote.path, null, newLeaf);
      return;
    }
    if (this.demo) {
      this.openDemoSource(this.demo.config.storageNotePath, null);
      return;
    }
    await this.plugin.openStorageNote(newLeaf, targetDay, sectionName);
  }

  async handleTaskToggle(entry, checkbox) {
    const { t } = this.state.config;
    const demoSession = this.demo;
    checkbox.disabled = true;
    const ok = demoSession
      ? demoSession.toggleTask(entry, true)
      : await this.plugin.toggleTask(entry, true);
    if (!ok) {
      checkbox.checked = false;
      checkbox.disabled = false;
      new Notice(t.noticeTaskConflict);
      return;
    }
    if (!demoSession) this.notes.delete(entry.path);
    await this.refresh();

    const doc = this.containerEl.ownerDocument;
    const fragment = doc.createDocumentFragment();
    const wrap = doc.createElement('div');
    wrap.className = 'todays-home-toast';
    const msg = doc.createElement('span');
    const summary = stripMarkdown(cleanTaskBody(entry));
    const truncated = summary.length > 26 ? `${summary.slice(0, 26)}…` : summary;
    msg.textContent = t.toastCompleted(truncated);
    wrap.appendChild(msg);
    const undo = doc.createElement('button');
    undo.type = 'button';
    undo.className = 'todays-home-toast-undo';
    undo.textContent = t.toastUndo;
    wrap.appendChild(undo);
    fragment.appendChild(wrap);

    const notice = new Notice(fragment, 6000);
    undo.addEventListener('click', async () => {
      undo.disabled = true;
      if (demoSession && this.demo !== demoSession) {
        notice.hide();
        return;
      }
      const restored = demoSession
        ? demoSession.toggleTask(entry, false)
        : await this.plugin.toggleTask(entry, false);
      notice.hide();
      if (restored) {
        if (!demoSession) this.notes.delete(entry.path);
        await this.refresh();
        new Notice(t.noticeTaskRestored);
      } else {
        new Notice(t.noticeTaskRestoreFailed);
      }
    });
  }

  scrollToSection(key) {
    const target = this.sectionEls[key];
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  render() {
    if (!this.state) return;
    const {
      config,
      day,
      activeDay,
      updatedAt,
      storageNote,
      storageUnavailable,
      selectedSchedule,
      deadlines,
      tasks,
      selectedMemos,
      selectedDoneCount,
      displayNames,
      unreadable,
    } = this.state;
    const { t, locale } = config;
    const dayRelation = activeDay === day ? 0 : (activeDay < day ? -1 : 1);
    const nowMinutes = this.demo ? this.demo.clockMinutes : nowPartsLocal().minutes;
    const overdueCount = tasks.filter(task => task.due && task.due < day).length;
    const todayDeadlineCount = deadlines.filter(item => (item.due ?? item.day) === day).length;

    this.root.empty();
    this.root.classList.toggle('is-demo', Boolean(this.demo));
    this.sectionEls = {};

    if (this.demo) {
      const banner = this.root.createDiv({ cls: 'todays-home-demo-banner', attr: { role: 'status' } });
      const info = banner.createDiv({ cls: 'todays-home-demo-banner-info' });
      info.createSpan({ text: t.demoBannerLabel, cls: 'todays-home-demo-pill' });
      info.createSpan({ text: t.demoBannerDesc, cls: 'todays-home-demo-desc' });
      this.createActionButton(banner, {
        text: t.demoExitBtn,
        icon: 'x',
        cls: 'todays-home-demo-exit',
        onClick: () => this.exitDemo(),
      });
    }

    // Header
    const header = this.root.createEl('header', { cls: 'todays-home-header' });
    const headerTop = header.createDiv({ cls: 'todays-home-header-top' });
    const titleBlock = headerTop.createDiv({ cls: 'todays-home-title-block' });
    const dateRow = titleBlock.createDiv({ cls: 'todays-home-date-row' });
    dateRow.createEl('div', {
      text: formatFullDate(activeDay, locale),
      cls: `todays-home-date${dayRelation !== 0 ? ' is-other-day' : ''}`,
    });
    const navGroup = dateRow.createDiv({ cls: 'todays-home-nav-group' });
    this.createActionButton(navGroup, {
      icon: 'chevron-left',
      cls: 'todays-home-icon-btn todays-home-nav-btn',
      title: t.prevDayTitle,
      onClick: () => this.shiftDay(-1),
    });
    this.createActionButton(navGroup, {
      icon: 'chevron-right',
      cls: 'todays-home-icon-btn todays-home-nav-btn',
      title: t.nextDayTitle,
      onClick: () => this.shiftDay(1),
    });
    if (dayRelation !== 0) {
      this.createActionButton(navGroup, {
        text: t.backToToday,
        cls: 'todays-home-ghost-btn todays-home-today-btn',
        title: t.backToTodayTitle,
        onClick: () => this.goToToday(),
      });
    }
    titleBlock.createEl('div', { text: t.pluginTitle, cls: 'todays-home-subtitle' });

    const utilBtns = headerTop.createDiv({ cls: 'todays-home-utils' });
    this.createActionButton(utilBtns, {
      icon: 'refresh-cw',
      cls: 'todays-home-icon-btn',
      title: t.refreshTitle,
      onClick: () => this.refresh(true),
    });
    this.createActionButton(utilBtns, {
      text: t.settingsLabel,
      icon: 'settings',
      cls: 'todays-home-ghost-btn',
      title: t.settingsTitle,
      onClick: () => this.plugin.openSettings(),
    });

    // Summary pills (in-page jump)
    const summary = header.createDiv({ cls: 'todays-home-summary' });
    const addStat = (label, count, sectionKey, tone = 'neutral', customTitle = null, customClick = null) => {
      const pill = summary.createEl('button', {
        type: 'button',
        cls: `todays-home-stat is-${tone}`,
        attr: { title: customTitle || t.scrollTo(label) },
      });
      pill.createSpan({ text: label, cls: 'todays-home-stat-label' });
      pill.createSpan({ text: String(count), cls: 'todays-home-stat-value' });
      pill.addEventListener('click', event => {
        if (customClick) customClick(event);
        else this.scrollToSection(sectionKey);
      });
    };
    addStat(t.statSchedule, selectedSchedule.length, 'schedule', selectedSchedule.length ? 'accent' : 'muted');
    addStat(t.statDeadlines, deadlines.length, 'deadlines', todayDeadlineCount ? 'warn' : (deadlines.length ? 'neutral' : 'muted'));
    if (overdueCount > 0) {
      addStat(t.statOverdue, overdueCount, 'tasks', 'danger', null, () => {
        this.taskFilter = 'overdue';
        this.taskQuery = '';
        this.render();
        this.scrollToSection('tasks');
      });
    }
    const followCount = tasks.filter(task => task.followUp && task.followUp <= day).length;
    if (followCount) {
      addStat(t.filterFollow, followCount, 'tasks', 'warn', null, () => {
        this.taskFilter = 'follow';
        this.taskQuery = '';
        this.render();
        this.scrollToSection('tasks');
      });
    }
    addStat(t.statTasks, tasks.length, 'tasks', tasks.length ? 'neutral' : 'muted');
    addStat(t.statMemos, selectedMemos.length, 'memos', selectedMemos.length ? 'neutral' : 'muted');
    if (selectedDoneCount > 0) {
      addStat(t.statDone, selectedDoneCount, 'tasks', 'done', t.statDoneTitle, event => {
        this.openStorageSection(config.taskHeading, event.metaKey || event.ctrlKey);
      });
    }

    // Primary Actions (self-contained: event, note, task)
    const actions = header.createDiv({ cls: 'todays-home-actions' });
    this.createActionButton(actions, {
      text: t.btnAddEvent,
      icon: 'calendar-plus',
      onClick: () => this.openCapture('event', activeDay),
    });
    this.createActionButton(actions, {
      text: t.btnAddMemo,
      icon: 'pen-line',
      cls: 'mod-cta',
      onClick: () => this.openCapture('memo', activeDay),
    });
    this.createActionButton(actions, {
      text: t.btnAddTask,
      icon: 'plus-circle',
      onClick: () => this.openCapture('task', activeDay),
    });

    this.createActionButton(actions, {
      text: t.btnDecision,
      icon: 'git-branch',
      onClick: () => this.openCapture('decision', activeDay),
    });

    const isInitialEmpty = !this.demo && (
      (!storageNote && !storageUnavailable)
      || (selectedSchedule.length === 0 && deadlines.length === 0 && tasks.length === 0 && selectedMemos.length === 0)
    );
    if (isInitialEmpty) {
      const invite = this.root.createDiv({ cls: 'todays-home-demo-invite' });
      const copy = invite.createDiv({ cls: 'todays-home-demo-invite-copy' });
      copy.createDiv({ text: t.demoInviteTitle, cls: 'todays-home-demo-invite-title' });
      copy.createDiv({ text: t.demoInviteDesc, cls: 'todays-home-demo-invite-desc' });
      this.createActionButton(invite, {
        text: t.demoBtn,
        icon: 'play',
        cls: 'mod-cta todays-home-demo-start',
        onClick: () => this.enterDemo(),
      });
    }

    if (config.showBrief && dayRelation >= 0) this.renderBrief(nowMinutes);

    // Sections
    this.renderScheduleSection(selectedSchedule, dayRelation, nowMinutes, config, activeDay, day);
    this.renderDeadlinesSection(deadlines, day, displayNames, config);
    this.renderTasksSection(tasks, day, displayNames, config);
    this.renderMemosSection(selectedMemos, config, dayRelation, activeDay, day);

    if (unreadable) {
      this.root.createEl('p', {
        text: t.unreadableWarning(unreadable),
        cls: 'todays-home-warning',
      });
    }

    const footer = this.root.createEl('footer', { cls: 'todays-home-footer' });
    footer.createSpan({ text: t.updatedAt(updatedAt) });
    if (config.showFooterHint) {
      footer.createSpan({ text: '·', cls: 'todays-home-footer-sep' });
      footer.createSpan({ text: t.footerHint });
    }
  }

  createSection(key, { title, icon, count, rightBuilder }) {
    const section = this.root.createEl('section', { cls: 'todays-home-section' });
    this.sectionEls[key] = section;
    const head = section.createDiv({ cls: 'todays-home-section-head' });
    const left = head.createDiv({ cls: 'todays-home-section-title' });
    if (icon) {
      const iconEl = left.createSpan({ cls: 'todays-home-section-icon', attr: { 'aria-hidden': 'true' } });
      renderIcon(iconEl, icon);
    }
    left.createEl('h2', { text: title });
    if (count !== undefined) left.createSpan({ text: String(count), cls: 'todays-home-count' });
    if (rightBuilder) {
      const right = head.createDiv({ cls: 'todays-home-section-right' });
      rightBuilder(right);
    }
    return section;
  }

  renderBrief(nowMinutes) {
    const { selectedSchedule, intervals, tasks, activeDay, day, config, storageUnavailable } = this.state;
    const { t } = config;
    const priorities = dailyPriorities(selectedSchedule, tasks, activeDay, day, config.deadlineWindowDays);
    const slots = storageUnavailable ? [] : focusSlots(intervals, config, activeDay === day ? nowMinutes : 0);
    if (!priorities.length && !slots.length) return;

    const section = this.createSection('brief', {
      title: activeDay === day ? t.briefTitle : t.briefPreview,
      icon: 'target',
    });
    section.addClass('todays-home-brief');
    for (const entry of priorities) {
      const row = section.createDiv({ cls: 'todays-home-priority' });
      const date = entry.due ?? entry.day;
      const meta = deadlineMeta(date, day, t);
      const label = entry.kind === 'schedule' ? entry.parsed.badge || t.deadlineBadge : meta.label;
      const tone = entry.kind === 'task' && !entry.due ? 'later' : meta.tone;
      row.createSpan({ text: label, cls: `todays-home-badge is-${tone}` });
      const textEl = row.createDiv({ cls: 'todays-home-text' });
      renderRichText(textEl, entry.parsed?.body ?? cleanTaskBody(entry));
      this.createJumpButton(row, {
        title: t.openLineTitle(entry.path, '', entry.line + 1),
        cls: 'is-compact',
        onOpen: newLeaf => this.openEntry(entry, newLeaf),
      });
    }
    if (slots.length) {
      const bar = section.createDiv({ cls: 'todays-home-slots' });
      bar.createSpan({ text: t.freeSlots });
      for (const time of slots) {
        this.createActionButton(bar, {
          text: time,
          cls: 'todays-home-ghost-btn',
          title: `${t.slotAction} · ${time}`,
          onClick: () => this.openCapture('event', activeDay, { time }),
        });
      }
    }
  }

  renderScheduleSection(entries, dayRelation, nowMinutes, config, activeDay, today) {
    const { t, locale } = config;
    const shortLabel = formatShortDate(activeDay, today, locale);
    const section = this.createSection('schedule', {
      title: dayRelation === 0 ? t.sectionSchedule : t.sectionScheduleForDay(shortLabel),
      icon: 'calendar-clock',
      count: entries.length,
      rightBuilder: right => {
        this.createJumpButton(right, {
          label: t.openScheduleBtn,
          title: dayRelation === 0 ? t.openScheduleTitle : t.openScheduleForDayTitle(shortLabel),
          cls: 'is-subtle',
          onOpen: newLeaf => this.openStorageSection(config.scheduleHeading, newLeaf),
        });
      },
    });

    if (!entries.length) {
      section.createEl('p', {
        text: dayRelation === 0 ? t.emptySchedule : t.emptyScheduleForDay,
        cls: 'todays-home-empty',
      });
      return;
    }

    const states = entries.map(entry => scheduleState(entry.parsed, nowMinutes, entry.isDeadline, dayRelation));
    const nextIndex = findNextScheduleIndex(entries, states, nowMinutes, dayRelation);

    const list = section.createEl('ul', { cls: 'todays-home-list todays-home-schedule-list' });
    entries.forEach((entry, index) => {
      const state = states[index];
      const isNext = index === nextIndex;
      const item = list.createEl('li', {
        cls: `todays-home-row todays-home-schedule-row is-${state}${isNext ? ' is-next' : ''}${entry.isDeadline ? ' is-deadline' : ''}`,
      });

      const timeCol = item.createDiv({ cls: 'todays-home-time-col' });
      if (entry.parsed.badge) {
        timeCol.createSpan({
          text: entry.parsed.badge,
          cls: `todays-home-time-pill is-${entry.parsed.kind}`,
        });
      } else {
        timeCol.createSpan({ text: t.notePill, cls: 'todays-home-time-pill is-none' });
      }

      const body = item.createDiv({ cls: 'todays-home-body' });
      const textEl = body.createSpan({ cls: 'todays-home-text' });
      renderRichText(textEl, entry.parsed.body);

      const tags = item.createDiv({ cls: 'todays-home-row-end' });
      if (state === 'current') {
        tags.createSpan({ text: t.inProgress, cls: 'todays-home-badge is-current' });
      } else if (isNext) {
        tags.createSpan({ text: t.nextUp, cls: 'todays-home-badge is-next' });
      }
      if (entry.isDeadline) {
        tags.createSpan({ text: t.deadlineBadge, cls: 'todays-home-badge is-today' });
      }
    });
  }

  renderDeadlinesSection(entries, today, displayNames, config) {
    const { t, locale, deadlineWindowDays } = config;
    const section = this.createSection('deadlines', {
      title: t.sectionDeadlines(deadlineWindowDays),
      icon: 'alarm-clock',
      count: entries.length,
    });

    if (!entries.length) {
      section.createEl('p', { text: t.emptyDeadlines(deadlineWindowDays), cls: 'todays-home-empty' });
      return;
    }

    const list = section.createEl('ul', { cls: 'todays-home-list' });
    for (const entry of entries) {
      const targetDay = entry.due ?? entry.day;
      const meta = deadlineMeta(targetDay, today, t);
      const src = sourceInfo(entry, today, displayNames);
      const item = list.createEl('li', { cls: `todays-home-row todays-home-deadline-row is-tone-${meta.tone}` });

      if (entry.kind === 'task') {
        const checkWrap = item.createDiv({ cls: 'todays-home-check-col' });
        const checkbox = checkWrap.createEl('input', {
          type: 'checkbox',
          cls: 'todays-home-checkbox',
          attr: { 'aria-label': t.completeTaskAria(stripMarkdown(cleanTaskBody(entry))) },
        });
        checkbox.addEventListener('change', () => {
          if (checkbox.checked) this.handleTaskToggle(entry, checkbox);
        });
      }

      const main = item.createDiv({ cls: 'todays-home-deadline-main' });
      const metaRow = main.createDiv({ cls: 'todays-home-meta-row' });
      metaRow.createSpan({ text: meta.label, cls: `todays-home-badge is-${meta.tone}` });
      metaRow.createSpan({ text: formatShortDate(targetDay, today, locale), cls: 'todays-home-meta-date' });

      let bodyText = entry.kind === 'task' ? cleanTaskBody(entry) : entry.text;
      if (entry.kind === 'schedule') {
        const parsed = parseScheduleText(entry.text, t);
        if (parsed.badge) {
          metaRow.createSpan({ text: parsed.badge, cls: 'todays-home-meta-time' });
        }
        bodyText = parsed.body;
      } else {
        metaRow.createSpan({ text: t.taskKind, cls: 'todays-home-kind-tag' });
      }

      const textEl = main.createDiv({ cls: 'todays-home-text' });
      renderRichText(textEl, bodyText);

      const endCol = item.createDiv({ cls: 'todays-home-row-end' });
      const headingLabel = entry.heading ? ` › ${stripMarkdown(entry.heading)}` : '';
      this.createJumpButton(endCol, {
        label: src.shortLabel,
        title: t.openPathTitle(entry.path, headingLabel),
        onOpen: newLeaf => this.openEntry(entry, newLeaf),
      });
    }
  }

  renderTasksSection(tasks, today, displayNames, config) {
    const { t, locale } = config;
    const section = this.createSection('tasks', {
      title: t.sectionTasks,
      icon: 'list-todo',
      count: tasks.length,
      rightBuilder: tasks.length
        ? right => {
          const seg = right.createDiv({ cls: 'todays-home-segment', attr: { role: 'group', 'aria-label': t.viewModeAria } });
          const addMode = (mode, label) => {
            const btn = seg.createEl('button', {
              type: 'button',
              text: label,
              cls: `todays-home-segment-btn${this.taskMode === mode ? ' is-active' : ''}`,
              attr: { 'aria-pressed': String(this.taskMode === mode) },
            });
            btn.addEventListener('click', () => {
              if (this.taskMode === mode) return;
              this.taskMode = mode;
              this.persistUiState();
              this.render();
            });
          };
          addMode('grouped', t.modeGrouped);
          addMode('due', t.modeDue);
        }
        : null,
    });

    if (!tasks.length) {
      section.createEl('p', { text: t.emptyTasks, cls: 'todays-home-empty' });
      return;
    }

    const searchWrap = section.createDiv({ cls: 'todays-home-search-wrap' });
    const searchIcon = searchWrap.createSpan({ cls: 'todays-home-search-icon', attr: { 'aria-hidden': 'true' } });
    renderIcon(searchIcon, 'search');
    const searchInput = searchWrap.createEl('input', {
      type: 'search',
      cls: 'todays-home-search-input',
      attr: {
        placeholder: t.taskSearchPlaceholder,
        'aria-label': t.taskSearchPlaceholder,
      },
    });
    searchInput.value = this.taskQuery;
    const clearBtn = searchWrap.createEl('button', {
      type: 'button',
      cls: `todays-home-search-clear${this.taskQuery ? '' : ' is-hidden'}`,
      attr: {
        title: t.taskSearchClearTitle,
        'aria-label': t.taskSearchClearTitle,
      },
    });
    renderIcon(clearBtn, 'x');

    const resultsEl = section.createDiv({ cls: 'todays-home-task-results' });
    const syncClearButton = () => {
      clearBtn.classList.toggle('is-hidden', !this.taskQuery);
    };
    const updateResults = () => {
      this.renderTaskResults(resultsEl, tasks, today, displayNames, config, () => {
        this.taskQuery = '';
        this.taskFilter = 'all';
        searchInput.value = '';
        syncClearButton();
        updateResults();
        searchInput.focus();
      });
    };

    searchInput.addEventListener('input', () => {
      this.taskQuery = searchInput.value;
      syncClearButton();
      updateResults();
    });
    clearBtn.addEventListener('click', () => {
      this.taskQuery = '';
      searchInput.value = '';
      syncClearButton();
      updateResults();
      searchInput.focus();
    });

    updateResults();
  }

  renderTaskResults(container, tasks, today, displayNames, config, onResetFilters) {
    const { t, locale } = config;
    container.empty();

    const filters = taskFilters(tasks, today, t);
    const noteCounts = new Map();
    for (const task of tasks) {
      noteCounts.set(task.path, (noteCounts.get(task.path) ?? 0) + 1);
    }

    const sortedPaths = Array.from(noteCounts.keys()).sort((a, b) => {
      const na = displayNames.get(a) ?? noteBasename(a);
      const nb = displayNames.get(b) ?? noteBasename(b);
      return na.localeCompare(nb, locale);
    });
    for (const path of sortedPaths) {
      filters.push({
        key: path,
        label: displayNames.get(path) ?? noteBasename(path),
        count: noteCounts.get(path),
        matches: task => task.path === path,
      });
    }

    const active = filters.find(filter => filter.key === this.taskFilter) ?? filters[0];
    this.taskFilter = active.key;

    if (filters.length > 2) {
      const bar = container.createDiv({ cls: 'todays-home-filters', attr: { role: 'group', 'aria-label': t.filterAria } });
      for (const filter of filters) {
        const toneCls = filter.tone ? ` is-${filter.tone}` : '';
        const chip = bar.createEl('button', {
          type: 'button',
          cls: `todays-home-chip${toneCls}${this.taskFilter === filter.key ? ' is-active' : ''}`,
          attr: { 'aria-pressed': String(this.taskFilter === filter.key) },
        });
        chip.createSpan({ text: filter.label });
        chip.createSpan({ text: String(filter.count), cls: 'todays-home-chip-count' });
        chip.addEventListener('click', () => {
          if (this.taskFilter === filter.key) return;
          this.taskFilter = filter.key;
          this.renderTaskResults(container, tasks, today, displayNames, config, onResetFilters);
        });
      }
    }

    const tokens = this.taskQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtered = tasks.filter(task => {
      if (active.matches && !active.matches(task)) return false;
      if (!tokens.length) return true;
      const noteName = displayNames.get(task.path) ?? noteBasename(task.path);
      const haystack = `${stripMarkdown(cleanTaskBody(task))} ${noteName} ${stripMarkdown(task.heading)} ${task.due ?? ''}`.toLowerCase();
      return tokens.every(token => haystack.includes(token));
    });

    if (!filtered.length) {
      const emptyBox = container.createDiv({ cls: 'todays-home-empty-filter' });
      emptyBox.createEl('p', { text: t.emptyFilteredTasks, cls: 'todays-home-empty' });
      const resetBtn = emptyBox.createEl('button', {
        type: 'button',
        text: t.clearFiltersBtn,
        cls: 'todays-home-reset-btn',
      });
      resetBtn.addEventListener('click', onResetFilters);
      return;
    }

    if (this.taskMode === 'due') {
      const list = container.createEl('ul', { cls: 'todays-home-list' });
      for (const task of filtered) {
        this.renderTaskRow(list, task, today, displayNames, config, { showSourceBadge: true, showSubHeading: true });
      }
      return;
    }

    const groups = groupTasks(filtered, today, displayNames, locale, t);
    const groupWrap = container.createDiv({ cls: 'todays-home-groups' });
    for (const group of groups) {
      const isCollapsed = this.collapsedGroups.has(group.id);
      const card = groupWrap.createDiv({
        cls: `todays-home-group is-${group.tone}${isCollapsed ? ' is-collapsed' : ''}`,
      });
      const head = card.createDiv({ cls: 'todays-home-group-head' });

      const toggle = head.createEl('button', {
        type: 'button',
        cls: 'todays-home-group-toggle',
        attr: { 'aria-expanded': String(!isCollapsed) },
      });
      const chev = toggle.createSpan({ cls: 'todays-home-chevron', attr: { 'aria-hidden': 'true' } });
      renderIcon(chev, isCollapsed ? 'chevron-right' : 'chevron-down');
      toggle.createSpan({ text: group.title, cls: 'todays-home-group-title' });
      toggle.createSpan({ text: String(group.items.length), cls: 'todays-home-count is-small' });
      toggle.addEventListener('click', () => {
        if (this.collapsedGroups.has(group.id)) this.collapsedGroups.delete(group.id);
        else this.collapsedGroups.add(group.id);
        this.persistUiState();
        this.renderTaskResults(container, tasks, today, displayNames, config, onResetFilters);
      });

      if (group.path) {
        this.createJumpButton(head, {
          label: t.openNoteBtn,
          title: t.openPathTitle(group.path, ''),
          cls: 'is-subtle',
          onOpen: newLeaf => this.openFileAtLine(group.path, null, newLeaf),
        });
      }

      if (isCollapsed) continue;

      const list = card.createEl('ul', { cls: 'todays-home-list' });
      let prevHeading = null;
      for (const task of group.items) {
        const headingText = stripMarkdown(task.heading);
        if (group.showHeadingLabels && headingText && headingText !== prevHeading) {
          list.createEl('li', {
            text: headingText,
            cls: 'todays-home-subheading',
          });
          prevHeading = headingText;
        }
        this.renderTaskRow(list, task, today, displayNames, config, {
          showSourceBadge: group.showSourceBadge,
          showSubHeading: false,
        });
      }
    }
  }

  renderTaskRow(list, task, today, displayNames, config, { showSourceBadge, showSubHeading }) {
    const { t, locale } = config;
    const src = sourceInfo(task, today, displayNames);
    const meta = task.due ? deadlineMeta(task.due, today, t) : null;
    const item = list.createEl('li', {
      cls: `todays-home-row todays-home-task-row${meta?.tone === 'overdue' ? ' is-tone-overdue' : ''}`,
    });

    const checkWrap = item.createDiv({ cls: 'todays-home-check-col' });
    const checkbox = checkWrap.createEl('input', {
      type: 'checkbox',
      cls: 'todays-home-checkbox',
      attr: { 'aria-label': t.completeTaskAria(stripMarkdown(cleanTaskBody(task))) },
    });
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) this.handleTaskToggle(task, checkbox);
    });

    const body = item.createDiv({ cls: 'todays-home-body' });
    if (meta || task.owner !== 'mine') {
      const metaRow = body.createDiv({ cls: 'todays-home-meta-row' });
      if (meta) {
        metaRow.createSpan({ text: meta.label, cls: `todays-home-badge is-${meta.tone}` });
        metaRow.createSpan({ text: formatShortDate(task.due, today, locale), cls: 'todays-home-meta-date' });
      }
      if (task.owner !== 'mine') {
        const due = task.followUp && task.followUp <= today;
        const label = task.owner === 'delegated' ? t.filterDelegated : t.filterWaiting;
        metaRow.createSpan({ text: label, cls: 'todays-home-badge is-later' });
        if (task.followUp) {
          if (due) metaRow.createSpan({ text: t.filterFollow, cls: 'todays-home-badge is-soon' });
          metaRow.createSpan({ text: formatShortDate(task.followUp, today, locale), cls: 'todays-home-meta-date' });
        }
      }
    }
    const textEl = body.createDiv({ cls: 'todays-home-text' });
    const bodyText = cleanTaskBody(task);
    renderRichText(textEl, task.owner === 'mine' ? bodyText : withoutStatus(bodyText, task.followUp) || bodyText);

    const cleanHeading = stripMarkdown(task.heading);
    if (showSubHeading && cleanHeading) {
      body.createDiv({ text: cleanHeading, cls: 'todays-home-inline-heading' });
    }

    const endCol = item.createDiv({ cls: 'todays-home-row-end' });
    const headingSuffix = cleanHeading ? ` › ${cleanHeading}` : '';
    this.createJumpButton(endCol, {
      label: showSourceBadge ? src.shortLabel : t.openCompactBtn,
      title: t.openLineTitle(task.path, headingSuffix, task.line + 1),
      cls: showSourceBadge ? '' : 'is-compact',
      onOpen: newLeaf => this.openEntry(task, newLeaf),
    });
  }

  renderMemosSection(memos, config, dayRelation, activeDay, today) {
    const { t, locale } = config;
    const shortLabel = formatShortDate(activeDay, today, locale);
    const section = this.createSection('memos', {
      title: dayRelation === 0 ? t.sectionMemos : t.sectionMemosForDay(shortLabel),
      icon: 'sticky-note',
      count: memos.length,
      rightBuilder: right => {
        this.createJumpButton(right, {
          label: t.openMemoBtn,
          title: dayRelation === 0 ? t.openMemoTitle : t.openMemoForDayTitle(shortLabel),
          cls: 'is-subtle',
          onOpen: newLeaf => this.openStorageSection(config.memoHeading, newLeaf),
        });
      },
    });

    if (!memos.length) {
      section.createEl('p', {
        text: dayRelation === 0 ? t.emptyMemos : t.emptyMemosForDay,
        cls: 'todays-home-empty',
      });
      return;
    }

    const list = section.createEl('ul', { cls: 'todays-home-list todays-home-memo-list' });
    for (const memo of memos) {
      const item = list.createEl('li', {
        cls: `todays-home-row todays-home-memo-row${memo.indent ? ` is-indent-${memo.indent}` : ''}`,
      });
      item.createSpan({ text: '•', cls: 'todays-home-memo-dot', attr: { 'aria-hidden': 'true' } });
      const textEl = item.createDiv({ cls: 'todays-home-text' });
      renderRichText(textEl, memo.text);
      if (!/^(?:\[[ xX]\]|\d+[.)]\s+\[[ xX]\]|#decision)\s/i.test(memo.text)) {
        this.createActionButton(item, {
          icon: 'list-plus',
          title: t.btnPromote,
          cls: 'todays-home-icon-btn',
          onClick: () => this.openCapture('task', activeDay, memoDraft(memo.text)),
        });
      }
    }
  }
}

class TodaysHomeSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    const { t, locale } = this.plugin.getRuntimeConfig();
    const { settings } = this.plugin;

    new Setting(containerEl).setName(t.settingsQuickSetup).setHeading();

    new Setting(containerEl)
      .setName(t.settingsLanguageName)
      .setDesc(t.settingsLanguageDesc)
      .addDropdown(dropdown => dropdown
        .addOption('auto', t.settingsLanguageAuto)
        .addOption('en', t.settingsLanguageEn)
        .addOption('zh', t.settingsLanguageZh)
        .addOption('de', t.settingsLanguageDe)
        .addOption('ru', t.settingsLanguageRu)
        .addOption('ja', t.settingsLanguageJa)
        .setValue(settings.language)
        .onChange(async value => {
          settings.language = value;
          await this.plugin.saveSettings();
          this.display();
        }));

    let selectedPreset = SUPPORTED_LOCALES.includes(locale) ? locale : 'en';
    new Setting(containerEl)
      .setName(t.settingsPresetName)
      .setDesc(t.settingsPresetDesc)
      .addDropdown(dropdown => {
        for (const code of SUPPORTED_LOCALES) {
          dropdown.addOption(code, t.settingsPresetLabels[code]);
        }
        dropdown
          .setValue(selectedPreset)
          .onChange(value => {
            selectedPreset = value;
          });
      })
      .addButton(btn => btn
        .setButtonText(t.settingsPresetApplyBtn)
        .onClick(async () => {
          const preset = PRESETS[selectedPreset] ?? PRESETS.en;
          Object.assign(settings, preset);
          await this.plugin.saveSettings();
          new Notice(t.settingsPresetApplied(t.settingsPresetLabels[selectedPreset]));
          this.display();
        }));

    new Setting(containerEl).setName(t.settingsGeneralHeading).setHeading();

    new Setting(containerEl)
      .setName(t.settingsHomePathName)
      .setDesc(t.settingsHomePathDesc)
      .addText(text => text
        .setPlaceholder("Todays Home.md")
        .setValue(settings.homeNotePath)
        .onChange(async value => {
          settings.homeNotePath = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(t.settingsStoragePathName)
      .setDesc(t.settingsStoragePathDesc)
      .addText(text => text
        .setPlaceholder("Todays Home Inbox.md")
        .setValue(settings.storageNotePath)
        .onChange(async value => {
          settings.storageNotePath = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(t.settingsScheduleHeadingName)
      .setDesc(t.settingsScheduleHeadingDesc)
      .addText(text => text
        .setPlaceholder('Schedule')
        .setValue(settings.scheduleHeading)
        .onChange(async value => {
          settings.scheduleHeading = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(t.settingsMemoHeadingName)
      .setDesc(t.settingsMemoHeadingDesc)
      .addText(text => text
        .setPlaceholder('Notes')
        .setValue(settings.memoHeading)
        .onChange(async value => {
          settings.memoHeading = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(t.settingsTaskHeadingName)
      .setDesc(t.settingsTaskHeadingDesc)
      .addText(text => text
        .setPlaceholder('Tasks')
        .setValue(settings.taskHeading)
        .onChange(async value => {
          settings.taskHeading = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl).setName(t.settingsTasksHeading).setHeading();

    new Setting(containerEl)
      .setName(t.settingsTaskScopeName)
      .setDesc(t.settingsTaskScopeDesc)
      .addDropdown(dropdown => dropdown
        .addOption('vault', t.settingsTaskScopeVault)
        .addOption('folders', t.settingsTaskScopeFolders)
        .setValue(settings.taskScope)
        .onChange(async value => {
          settings.taskScope = value;
          await this.plugin.saveSettings();
          this.display();
        }));

    if (settings.taskScope === 'folders') {
      new Setting(containerEl)
        .setName(t.settingsTaskFoldersName)
        .setDesc(t.settingsTaskFoldersDesc)
        .addTextArea(text => {
          text
            .setPlaceholder('Projects\nAreas')
            .setValue(settings.taskFolders)
            .onChange(async value => {
              settings.taskFolders = value;
              await this.plugin.saveSettings();
            });
          text.inputEl.rows = 3;
          text.inputEl.addClass('todays-home-setting-textarea');
        });
    }

    new Setting(containerEl)
      .setName(t.settingsExcludedFoldersName)
      .setDesc(t.settingsExcludedFoldersDesc)
      .addTextArea(text => {
        text
          .setPlaceholder('Templates\nArchive')
          .setValue(settings.excludedFolders)
          .onChange(async value => {
            settings.excludedFolders = value;
            await this.plugin.saveSettings();
          });
        text.inputEl.rows = 2;
        text.inputEl.addClass('todays-home-setting-textarea');
      });

    new Setting(containerEl)
      .setName(t.settingsDeadlineDaysName)
      .setDesc(t.settingsDeadlineDaysDesc)
      .addText(text => text
        .setPlaceholder('7')
        .setValue(String(settings.deadlineWindowDays))
        .onChange(async value => {
          const parsed = Number.parseInt(value, 10);
          if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 90) {
            settings.deadlineWindowDays = parsed;
            await this.plugin.saveSettings();
          }
        }));

    new Setting(containerEl)
      .setName(t.settingsDeadlineKeywordsName)
      .setDesc(t.settingsDeadlineKeywordsDesc)
      .addTextArea(text => {
        text
          .setPlaceholder('deadline, due, submit by')
          .setValue(settings.deadlineKeywords)
          .onChange(async value => {
            settings.deadlineKeywords = value;
            await this.plugin.saveSettings();
          });
        text.inputEl.rows = 2;
        text.inputEl.addClass('todays-home-setting-textarea');
      });

    new Setting(containerEl)
      .setName(t.settingsExcludeCommentName)
      .setDesc(t.settingsExcludeCommentDesc)
      .addText(text => text
        .setPlaceholder('<!-- todays-home-ignore -->')
        .setValue(settings.excludeComment)
        .onChange(async value => {
          settings.excludeComment = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl).setName(t.briefTitle).setHeading();
    new Setting(containerEl)
      .setName(t.settingsBrief)
      .setDesc(t.settingsBriefDesc)
      .addToggle(toggle => toggle.setValue(settings.showBrief !== false).onChange(async value => {
        settings.showBrief = value;
        await this.plugin.saveSettings();
        this.display();
      }));

    if (settings.showBrief !== false) {
      const field = (key, parse, desc) => {
        new Setting(containerEl).setName(t[key]).setDesc(desc).addText(text => {
          text.setPlaceholder(String(DEFAULT_SETTINGS[key])).setValue(String(settings[key]));
          text.inputEl.addEventListener('change', async () => {
            const value = parse(text.getValue().trim());
            if (value !== null && value !== settings[key]) {
              settings[key] = value;
              await this.plugin.saveSettings();
            }
            text.setValue(String(settings[key]));
          });
        });
      };
      field('workHours', raw => parseWorkHours(raw) ? raw : null, t.workHoursDesc);
      field('minGap', raw => validMinutes(raw, 1, 1440), '1–1440');
      field('buffer', raw => validMinutes(raw, 0, 180), '0–180');
    }

    new Setting(containerEl).setName(t.settingsDisplayHeading).setHeading();

    new Setting(containerEl)
      .setName(t.settingsSortScheduleName)
      .setDesc(t.settingsSortScheduleDesc)
      .addToggle(toggle => toggle
        .setValue(settings.sortScheduleByTime !== false)
        .onChange(async value => {
          settings.sortScheduleByTime = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(t.settingsFooterHintName)
      .setDesc(t.settingsFooterHintDesc)
      .addToggle(toggle => toggle
        .setValue(settings.showFooterHint)
        .onChange(async value => {
          settings.showFooterHint = value;
          await this.plugin.saveSettings();
        }));

    const fundingUrl = this.plugin.getPrimaryFundingUrl();
    if (fundingUrl) {
      new Setting(containerEl).setName(t.settingsSupportHeading).setHeading();
      new Setting(containerEl)
        .setName(t.settingsSupportName)
        .setDesc(t.settingsSupportDesc)
        .addButton(btn => btn
          .setButtonText(t.settingsSupportBtn)
          .onClick(() => {
            window.open(fundingUrl, '_blank', 'noopener,noreferrer');
          }));
    }
  }
}

class TodaysHomeDemoItemView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.dashboard = null;
  }

  getViewType() {
    return DEMO_VIEW_TYPE;
  }

  getDisplayText() {
    return this.plugin.getRuntimeConfig().t.demoViewTitle;
  }

  getIcon() {
    return 'house';
  }

  async onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass('todays-home-demo-pane');
    this.dashboard = new TodaysHomeView(this.contentEl, this.plugin, '', {
      startInDemo: true,
      standaloneDemo: true,
      onExitDemo: () => this.leaf.detach(),
    });
    this.addChild(this.dashboard);
  }

  async onClose() {
    this.dashboard = null;
    this.contentEl.empty();
  }
}

class TodaysHomePlugin extends Plugin {
  constructor(app, manifest) {
    super(app, manifest);
    this.settings = { ...DEFAULT_SETTINGS };
    this.views = new Set();
  }

  async onload() {
    await this.loadSettings();

    const { t } = this.getRuntimeConfig();
    this.registerView(DEMO_VIEW_TYPE, leaf => new TodaysHomeDemoItemView(leaf, this));
    this.registerMarkdownCodeBlockProcessor(CODE_BLOCK_LANG, (_source, element, context) => {
      context.addChild(new TodaysHomeView(element, this, context.sourcePath));
    });

    this.addRibbonIcon('house', t.ribbonTitle, () => this.openHome());
    this.addCommand({ id: 'open', name: t.cmdOpen, callback: () => this.openHome() });
    this.addCommand({ id: 'try-demo', name: t.cmdTryDemo, callback: () => this.openDemo() });
    this.addCommand({ id: 'capture-event', name: t.cmdAddEvent, callback: () => this.openCapture('event') });
    this.addCommand({ id: 'capture-memo', name: t.cmdAddMemo, callback: () => this.openCapture('memo') });
    this.addCommand({ id: 'capture-task', name: t.cmdAddTask, callback: () => this.openCapture('task') });
    this.addCommand({ id: 'capture-decision', name: t.btnDecision, callback: () => this.openCapture('decision') });
    this.addCommand({ id: 'open-storage', name: t.cmdOpenStorage, callback: () => this.openStorageNote() });
    this.addSettingTab(new TodaysHomeSettingTab(this.app, this));
  }

  onunload() {
    this.views.clear();
  }

  attachDashboardView(view) {
    this.views.add(view);
  }

  detachDashboardView(view) {
    this.views.delete(view);
  }

  async loadSettings() {
    const loaded = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded);
    this.settings.sortScheduleByTime = this.settings.sortScheduleByTime !== false;
    this.settings.savedTaskMode = this.settings.savedTaskMode === 'due' ? 'due' : 'grouped';
    this.settings.collapsedGroups = Array.isArray(this.settings.collapsedGroups)
      ? Array.from(new Set(this.settings.collapsedGroups.filter(item => typeof item === 'string'))).slice(0, 200)
      : [];
  }

  getSavedTaskMode() {
    return this.settings.savedTaskMode === 'due' ? 'due' : 'grouped';
  }

  getSavedCollapsedGroups() {
    return Array.isArray(this.settings.collapsedGroups) ? this.settings.collapsedGroups : [];
  }

  async saveUiState(taskMode, collapsedGroups) {
    this.settings.savedTaskMode = taskMode === 'due' ? 'due' : 'grouped';
    this.settings.collapsedGroups = Array.from(new Set(collapsedGroups.filter(item => typeof item === 'string'))).slice(0, 200);
    await this.saveData(this.settings);
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.refreshAllViews();
  }

  refreshAllViews() {
    for (const view of this.views) {
      view.refresh(true);
    }
  }

  getRuntimeConfig() {
    const locale = resolveLocale(this.settings.language);
    return buildRuntimeConfig(this.settings, locale);
  }

  getPrimaryFundingUrl() {
    const funding = this.manifest?.fundingUrl;
    if (typeof funding === 'string' && funding.trim()) return funding.trim();
    if (funding && typeof funding === 'object') {
      const first = Object.values(funding).find(value => typeof value === 'string' && value.trim());
      return first ? first.trim() : '';
    }
    return '';
  }

  openSettings() {
    if (this.app.setting?.open) {
      this.app.setting.open();
      this.app.setting.openTabById?.(this.manifest.id);
    }
  }

  openCapture(kind, targetDay = null, draft = {}, demoContext = null) {
    new CaptureModal(this.app, this, kind, targetDay, draft, demoContext).open();
  }

  async openDemo(newLeaf = false) {
    const existingDemoLeaf = this.app.workspace.getLeavesOfType(DEMO_VIEW_TYPE)?.[0];
    if (existingDemoLeaf) {
      this.app.workspace.revealLeaf?.(existingDemoLeaf);
      return;
    }
    const existingView = Array.from(this.views).find(view => !view.standaloneDemo);
    if (existingView) {
      await existingView.enterDemo();
      const matchingLeaf = this.app.workspace.getLeavesOfType('markdown')
        ?.find(leaf => leaf.view?.containerEl?.contains?.(existingView.containerEl));
      if (matchingLeaf) this.app.workspace.revealLeaf?.(matchingLeaf);
      return;
    }
    await this.app.workspace.getLeaf(newLeaf).setViewState({
      type: DEMO_VIEW_TYPE,
      active: true,
    });
  }

  async ensureParentFolders(filePath) {
    const { vault } = this.app;
    const segments = normalizePath(filePath).split('/').slice(0, -1);
    let current = '';
    for (const segment of segments) {
      current = current ? `${current}/${segment}` : segment;
      if (vault.getFolderByPath(current)) continue;
      try {
        await vault.createFolder(current);
      } catch (error) {
        if (!vault.getFolderByPath(current)) throw error;
      }
    }
  }

  findFileCaseInsensitive(targetPath) {
    const normalized = normalizePath(targetPath);
    const direct = this.app.vault.getFileByPath(normalized);
    if (direct instanceof TFile) return direct;
    return this.app.vault.getMarkdownFiles().find(
      file => file.path.toLowerCase() === normalized.toLowerCase(),
    ) ?? null;
  }

  async openHome(newLeaf = false) {
    const config = this.getRuntimeConfig();
    const homePath = config.homeNotePath;
    try {
      let file = this.findFileCaseInsensitive(homePath);
      if (!file) {
        await this.ensureParentFolders(homePath);
        file = await this.app.vault.create(homePath, `\`\`\`${CODE_BLOCK_LANG}\n\`\`\`\n`);
      }
      await this.app.workspace.getLeaf(newLeaf).setViewState({
        type: 'markdown',
        state: { file: file.path, mode: 'preview' },
        active: true,
      });
    } catch (error) {
      console.error("Todays Home: failed to open home note", error);
      new Notice(config.t.noticeHomeOpenFailed);
    }
  }

  async findOrCreateStorageNote(initialContent = '') {
    const config = this.getRuntimeConfig();
    const existing = this.findFileCaseInsensitive(config.storageNotePath);
    if (existing) return { file: existing, created: false };

    await this.ensureParentFolders(config.storageNotePath);
    try {
      return { file: await this.app.vault.create(config.storageNotePath, initialContent), created: true };
    } catch (error) {
      const file = this.findFileCaseInsensitive(config.storageNotePath);
      if (!(file instanceof TFile)) throw error;
      return { file, created: false };
    }
  }

  findOpenSourceView(path) {
    return this.app.workspace.getLeavesOfType('markdown')
      .map(leaf => leaf.view)
      .find(view => view instanceof MarkdownView && view.file?.path === path && view.getMode() === 'source');
  }

  async openStorageNote(newLeaf = false, day = todayLocal(), sectionName = null) {
    const config = this.getRuntimeConfig();
    try {
      const initial = [
        `## ${day}`,
        '',
        `### ${config.scheduleHeading}`,
        '',
        `### ${config.memoHeading}`,
        '',
        `### ${config.taskHeading}`,
        '',
      ].join('\n');
      const { file } = await this.findOrCreateStorageNote(initial);
      let line = null;
      const note = readNote(file.path, await this.app.vault.cachedRead(file), config);
      const dayInfo = note.daySections[day];
      if (dayInfo) {
        const key = sectionName ? sectionName.trim().toLowerCase() : '';
        line = (key && Number.isInteger(dayInfo.sections[key])) ? dayInfo.sections[key] : dayInfo.line;
      }
      const opts = Number.isInteger(line) ? { active: true, eState: { line } } : { active: true };
      await this.app.workspace.getLeaf(newLeaf).openFile(file, opts);
    } catch (error) {
      console.error("Todays Home: failed to open storage note", error);
      new Notice(config.t.noticeStorageOpenFailed);
    }
  }

  async writeStorageEntry(day, heading, entry, preventDuplicate = false) {
    const config = this.getRuntimeConfig();
    const initial = withStorageCapture('', day, heading, entry, config);
    const { file, created } = await this.findOrCreateStorageNote(initial);
    if (created) {
      this.refreshAllViews();
      return true;
    }

    // Check inside the same editor / vault transaction that inserts the copy.
    const plan = content => {
      if (preventDuplicate) {
        const existing = readNote(file.path, content, config).tasks;
        const candidate = entry.slice('- [ ] '.length);
        if (existing.some(task => sanitizeSingleLine(task.text) === candidate)) return null;
      }
      return captureToStorageEdit(content, day, heading, entry, config);
    };
    const view = this.findOpenSourceView(file.path);
    if (view) {
      const { editor } = view;
      const edit = plan(editor.getValue());
      if (!edit) return false;
      editor.replaceRange(edit.text, editor.offsetToPos(edit.start), editor.offsetToPos(edit.end));
    } else {
      let inserted = false;
      await this.app.vault.process(file, content => {
        const edit = plan(content);
        if (!edit) return content;
        inserted = true;
        return content.slice(0, edit.start) + edit.text + content.slice(edit.end);
      });
      if (!inserted) return false;
    }
    this.refreshAllViews();
    return true;
  }

  async captureEvent({ day, text, time, isDeadline }) {
    const config = this.getRuntimeConfig();
    const entry = formatEventEntry(config, { text, time, isDeadline });
    if (!entry) return;
    const eventDay = day && isValidIsoDate(day) ? day : todayLocal();
    await this.writeStorageEntry(eventDay, config.scheduleHeading, entry);
  }

  async capture(kind, text, due, targetDay = null, options = {}) {
    const config = this.getRuntimeConfig();
    const cleanText = sanitizeSingleLine(text);
    if (!cleanText) return;
    const isMemo = kind === 'memo';
    const heading = isMemo ? config.memoHeading : config.taskHeading;
    const effectiveDay = targetDay && isValidIsoDate(targetDay) ? targetDay : todayLocal();
    if (isMemo) return this.writeStorageEntry(effectiveDay, heading, `- ${cleanText}`);
    const entry = formatTaskEntry(cleanText, due, options);
    if (!entry) return;
    return this.writeStorageEntry(effectiveDay, heading, entry, options.fromMemo);
  }

  async toggleTask(entry, completed) {
    try {
      const file = this.app.vault.getFileByPath(entry.path);
      if (!(file instanceof TFile)) return false;

      const view = this.findOpenSourceView(file.path);
      if (view) {
        const { editor } = view;
        const edit = taskToggleEdit(editor.getValue(), entry, completed);
        if (!edit) return false;
        editor.replaceRange(edit.text, editor.offsetToPos(edit.start), editor.offsetToPos(edit.end));
        entry.line = edit.line;
        return true;
      }

      let updated = false;
      await this.app.vault.process(file, content => {
        const edit = taskToggleEdit(content, entry, completed);
        if (!edit) return content;
        updated = true;
        entry.line = edit.line;
        return content.slice(0, edit.start) + edit.text + content.slice(edit.end);
      });
      return updated;
    } catch (error) {
      console.error("Todays Home: failed to toggle task", error);
      return false;
    }
  }
}

module.exports = TodaysHomePlugin;
