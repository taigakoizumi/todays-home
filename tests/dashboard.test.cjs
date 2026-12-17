'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

class TFile {
  constructor(path, content) { this.path = path; this.content = content; }
}
class MarkdownView {}
const obsidian = {
  TFile, MarkdownView, ItemView: class { constructor(leaf) { this.leaf = leaf; } },
  Plugin: class {
    constructor(app) { this.app = app; }
    registerView() {}
  },
  Modal: class {}, PluginSettingTab: class {}, MarkdownRenderChild: class {},
  Notice: class { hide() {} },
  normalizePath: path => path, getLanguage: () => 'en',
};
const source = readFileSync(join(__dirname, '..', 'main.js'), 'utf8');
const {
  PluginClass, DEFAULT_SETTINGS, MESSAGES, DEMO_CONTENT, DEMO_VIEW_TYPE, DEMO_CLOCK_MINUTES,
  DemoSession, TodaysHomeView, buildDashboardState, buildRuntimeConfig, readNote, taskFilters, taskStatus,
  parseWorkHours, busyIntervals, focusSlots, dailyPriorities, compareTasksByDue, memoDraft, isScanSourcePath,
} = vm.runInNewContext(source + `
  ({ PluginClass: module.exports, DEFAULT_SETTINGS, MESSAGES, DEMO_CONTENT, DEMO_VIEW_TYPE, DEMO_CLOCK_MINUTES,
    DemoSession, TodaysHomeView, buildDashboardState, buildRuntimeConfig, readNote,
    taskFilters, taskStatus, parseWorkHours, busyIntervals, focusSlots, dailyPriorities,
    compareTasksByDue, memoDraft, isScanSourcePath })
`, { module: {}, require(name) { assert.equal(name, 'obsidian'); return obsidian; }, console });

const today = '2026-12-15';
const config = (changes = {}) => buildRuntimeConfig({ ...DEFAULT_SETTINGS, ...changes }, 'en');
const settings = config();
const parse = content => readNote(settings.storageNotePath, content, settings);
const slots = (lines, changes = {}, now = 0) => {
  const options = config(changes);
  const events = parse('## ' + today + '\n### Schedule\n' + lines).schedule;
  return Array.from(focusSlots(busyIntervals(events, today, options), options, now));
};

test('release metadata and all five message dictionaries stay aligned', () => {
  const manifest = require('../manifest.json');
  assert.equal(require('../versions.json')[manifest.version], manifest.minAppVersion);
  assert.equal(manifest.isDesktopOnly, false);
  assert.ok(manifest.description.endsWith('.'));
  assert.ok(!/obsidian|plugin/i.test(manifest.description));
  assert.deepEqual(Object.keys(MESSAGES).sort(), ['de', 'en', 'ja', 'ru', 'zh']);
  assert.deepEqual(Object.keys(DEMO_CONTENT).sort(), ['de', 'en', 'ja', 'ru', 'zh']);
  for (const t of Object.values(MESSAGES)) {
    assert.deepEqual(Object.keys(t).sort(), Object.keys(MESSAGES.en).sort());
    for (const key of Object.keys(t)) {
      assert.equal(typeof t[key], typeof MESSAGES.en[key], key);
      assert.ok(t[key], key);
    }
  }
  for (const demo of Object.values(DEMO_CONTENT)) {
    assert.deepEqual(Object.keys(demo).sort(), Object.keys(DEMO_CONTENT.en).sort());
    for (const key of Object.keys(demo)) {
      assert.equal(typeof demo[key], 'string', key);
      assert.ok(demo[key].trim(), key);
    }
  }
});

test('invalid saved preferences fall back to safe ranges and zero buffer works', () => {
  for (const range of ['18:00-08:00', '09:00-09:00', '25:00-27:00', 'oops']) assert.equal(parseWorkHours(range), null);
  const options = config({ minGap: -5, buffer: 0, workHours: 'invalid' });
  assert.equal(options.minGap, 45);
  assert.equal(options.buffer, 0);
  assert.equal(options.workHours.start, 540);
  assert.equal(parseWorkHours('8:00–24:00').end, 1440);
  assert.equal(config({ showBrief: false }).showBrief, false);
});

test('slot suggestions merge overlaps, skip deadlines and round elapsed time up', () => {
  const lines = '- 10:30-12:00 Sync\n- 10:00-11:00 Review\n- 14:00 Call\n- 16:00 Due\n- All day Offsite';
  assert.deepEqual(slots(lines), ['09:00–09:45', '12:15–13:45', '14:45–18:00']);
  assert.deepEqual(slots(lines, {}, 751), ['12:45–13:45', '14:45–18:00']);
  assert.deepEqual(slots(lines, {}, 1040), []);
  assert.deepEqual(slots('- 09:00-18:00 Workshop'), []);
  assert.deepEqual(slots('- 10:00 Call', { minGap: 60, buffer: 0 }), ['09:00–10:00', '10:30–18:00']);
});

test('adjacent dates, midnight ranges and the three-slot cap', () => {
  const lines = '- 22:00-02:00 Work\n## 2026-12-14\n### Schedule\n- 23:00-01:00 Travel';
  assert.deepEqual(slots(lines, { workHours: '00:00-24:00' }), ['01:15–21:45']);
  assert.deepEqual(slots('## 2026-12-16\n### Schedule\n- 00:05 Early', { workHours: '21:00-24:00' }), ['21:00–23:50']);
  assert.equal(slots('10:00 A\n12:00 B\n14:00 C\n16:00 D').length, 3);
});

test('waiting, delegated and follow-up metadata remain distinct from deadlines', () => {
  const tasks = parse([
    '- [ ] **@Alex** — Reply (since: 2026-12-12 · follow-up: 2026-12-15 · nudged: 1) [[Plan]]',
    '- [ ] Confirm #承認待ち (follow-up: 2026-12-16)',
    '- [ ] Layout #他担当 📅 2026-12-20',
    '- [ ] Call #delegated (follow-up: 2026-12-14)',
    '- [ ] Draft [due:: 2026-12-21]',
    '- [x] Done #waiting',
  ].join('\n')).tasks;
  assert.equal(tasks[0].due, null);
  const counts = Object.fromEntries(taskFilters(tasks, today, settings.t).map(f => [f.key, f.count]));
  assert.deepEqual(counts, { all: 5, week: 1, due: 2, mine: 1, waiting: 2, delegated: 2, follow: 2 });
  assert.equal(taskFilters(tasks, '2026-12-20', settings.t).find(f => f.key === 'week').count, 1);
  for (const text of ['`#waiting`', '[[Note #waiting]]', '#waiting/list', '#delegated2', '(follow-up: 2026-02-30)']) {
    assert.equal(taskStatus(text).owner, 'mine');
  }
  assert.equal(taskStatus('#返信待ち').owner, 'waiting');
});

test('brief respects ownership, day navigation and excluded sections', () => {
  const { tasks } = parse('## ' + today + '\n### Tasks\n- [ ] Inbox\n- [ ] Old 📅 2026-12-01\n- [ ] Their work #delegated 📅 2026-12-01\n- [ ] Due 📅 2026-12-16\n- [ ] Later 📅 2026-12-24\n### Ignore\n<!-- todays-home-ignore -->\n- [ ] Skip\n```\n- [ ] Code\n```');
  tasks.sort((a, b) => compareTasksByDue(a, b, 'en'));
  assert.equal(tasks.length, 5);
  const deadline = { isDeadline: true, path: 'One.md', line: 4, text: 'File' };
  const list = (day, events) => Array.from(dailyPriorities(events, tasks, day, today, 7), e => e.text.split(' ')[0]);
  assert.deepEqual(list(today, [deadline]), ['File', 'Old', 'Inbox']);
  assert.deepEqual(list(today, []), ['Old', 'Inbox', 'Due']);
  assert.deepEqual(list('2026-12-16', []), ['Due']);
  assert.deepEqual(list('2026-12-17', []), []);
  assert.equal(isScanSourcePath('Templates/Tasks.md', settings), false);
  assert.equal(isScanSourcePath('Other.md', config({ taskScope: 'folders', taskFolders: 'Work' })), false);
});

function blankVault() {
  const files = new Map();
  const views = [];
  const vault = {
    getFileByPath: path => files.get(path),
    getMarkdownFiles: () => Array.from(files.values()),
    async create(path, content) {
      assert.ok(!files.has(path));
      const file = new TFile(path, content);
      files.set(path, file);
      return file;
    },
    async process(file, update) { file.content = update(file.content); },
  };
  const workspace = {
    getLeavesOfType: () => views,
    getLeaf: () => ({ setViewState: async state => assert.equal(state.state.mode, 'preview') }),
  };
  return { plugin: new PluginClass({ vault, workspace }), files, views };
}

test('empty vault to home, timed capture, memo copy, completion and undo', async () => {
  const { plugin, files } = blankVault();
  await plugin.openHome();
  assert.equal(files.get(settings.homeNotePath).content, '```todays-home\n```\n');
  await plugin.captureEvent({ day: today, text: 'Workshop', time: '10:00–11:00' });
  const file = files.get(settings.storageNotePath);
  assert.equal(parse(file.content).schedule[0].text, '10:00–11:00 Workshop');
  await plugin.capture('memo', 'Check copy 📅 2026-12-18', null, today);
  const draft = memoDraft(parse(file.content).memos[0].text);
  assert.equal(draft.text, 'Check copy');
  assert.equal(await plugin.capture('task', draft.text, draft.due, today, draft), true);
  assert.equal(await plugin.capture('task', draft.text, draft.due, today, draft), false);
  const storage = parse(file.content);
  assert.equal(storage.tasks.length, 1);
  assert.equal(storage.memos.length, 1);
  const task = storage.tasks[0];
  assert.equal(task.due, '2026-12-18');
  assert.equal(await plugin.toggleTask(task, true), true);
  assert.equal(parse(file.content).doneByDay[today], 1);
  assert.equal(await plugin.toggleTask(task, false), true);
  file.content = file.content.replace('- [ ] Check copy', '- [ ] Changed');
  assert.equal(await plugin.toggleTask(task, true), false);
  assert.equal(files.size, 2);
});

test('old settings and unsaved editor text survive promotion with a follow-up', async () => {
  const { plugin, files, views } = blankVault();
  plugin.loadData = async () => ({ storageNotePath: 'Work.md', taskHeading: 'Actions', savedTaskMode: 'due' });
  await plugin.loadSettings();
  assert.equal(plugin.settings.savedTaskMode, 'due');
  assert.equal(plugin.getRuntimeConfig().showBrief, true);
  await plugin.capture('memo', 'Confirm', null, today);
  const file = files.get('Work.md');
  let live = file.content + '\n- Unsaved\n';
  const editor = {
    getValue: () => live,
    offsetToPos: n => n,
    replaceRange: (text, a, b) => { live = live.slice(0, a) + text + live.slice(b); },
  };
  views.push({ view: Object.assign(new MarkdownView(), { file, editor, getMode: () => 'source' }) });
  const opts = { fromMemo: true, owner: 'waiting', followUp: today };
  assert.equal(await plugin.capture('task', 'Confirm', '', today, opts), true);
  assert.equal(await plugin.capture('task', 'Confirm', '', today, opts), false);
  assert.match(live, /Unsaved/);
  assert.match(live, /### Actions\n- \[ \] Confirm #waiting \(follow-up: 2026-12-15\)/);
  assert.doesNotMatch(file.content, /#waiting/);
});

test('promotion separates editable dates and owner without altering code or links', () => {
  const draft = memoDraft('Read [[Info #waiting]] and `#delegated` #返信待ち (follow-up: 2026-12-16) 📅 2026-12-18');
  assert.equal(draft.text, 'Read [[Info #waiting]] and `#delegated`');
  assert.equal(draft.owner, 'waiting');
  assert.equal(draft.followUp, '2026-12-16');
  assert.equal(draft.due, '2026-12-18');
});

test('two open tasks may share a title if the deadlines differ', async () => {
  const { plugin, files } = blankVault();
  const options = { fromMemo: true, owner: 'delegated', followUp: '2026-12-16' };
  for (const due of ['2026-12-18', '2026-12-19']) {
    assert.equal(await plugin.capture('task', 'Follow up', due, today, options), true);
  }
  const { tasks } = parse(files.get(settings.storageNotePath).content);
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].owner, 'delegated');
  assert.equal(tasks[0].followUp, '2026-12-16');
  assert.deepEqual(Array.from(tasks, task => task.due).sort(), ['2026-12-18', '2026-12-19']);
});

test('in-memory sample session exposes priorities, focus slots, event capture and undo across all 5 locales', () => {
  const sampleDay = '2026-12-17';
  for (const locale of ['en', 'zh', 'de', 'ru', 'ja']) {
    const restrictive = buildRuntimeConfig({
      ...DEFAULT_SETTINGS,
      showBrief: false,
      taskScope: 'folders',
      taskFolders: 'PrivateOnly',
      workHours: '20:00-22:00',
      minGap: 120,
      buffer: 45,
    }, locale);
    const session = new DemoSession(restrictive, sampleDay);
    const state = buildDashboardState(session.readNotes(), {
      config: session.config,
      day: sampleDay,
      activeDay: sampleDay,
      updatedAt: '09:30',
    });

    assert.equal(state.selectedSchedule.length, 2, locale);
    assert.equal(state.tasks.length, 3, locale);

    const priorities = dailyPriorities(state.selectedSchedule, state.tasks, sampleDay, sampleDay, 7);
    assert.equal(priorities[0].path, DEMO_CONTENT[locale].projectNotePath, locale);
    assert.equal(priorities[0].due, sampleDay, locale);
    assert.ok(priorities[0].text.includes(DEMO_CONTENT[locale].taskToday), locale);

    const slotsBefore = Array.from(focusSlots(state.intervals, session.config, DEMO_CLOCK_MINUTES));
    assert.deepEqual(slotsBefore, ['10:15–10:45', '12:15–18:00'], locale);

    const filterCounts = Object.fromEntries(taskFilters(state.tasks, sampleDay, session.config.t).map(f => [f.key, f.count]));
    assert.equal(filterCounts.waiting, 1, locale);
    assert.equal(filterCounts.follow, 1, locale);

    // Book the gap between the 10:00-ending meeting and 11:00-starting meeting
    assert.equal(session.captureEvent({ day: sampleDay, text: DEMO_CONTENT[locale].taskToday, time: '10:15–10:45' }), true);
    const afterBook = buildDashboardState(session.readNotes(), {
      config: session.config,
      day: sampleDay,
      activeDay: sampleDay,
      updatedAt: '09:30',
    });
    assert.equal(afterBook.selectedSchedule.length, 3, locale);
    assert.deepEqual(Array.from(focusSlots(afterBook.intervals, session.config, DEMO_CLOCK_MINUTES)), ['12:15–18:00'], locale);

    // Complete and undo the priority task in memory
    const target = afterBook.tasks.find(task => task.due === sampleDay);
    assert.ok(target, locale);
    assert.equal(session.toggleTask(target, true), true, locale);
    assert.match(session.files.get(DEMO_CONTENT[locale].projectNotePath), /- \[x\] /);
    assert.equal(session.toggleTask(target, false), true, locale);
    assert.match(session.files.get(DEMO_CONTENT[locale].projectNotePath), /- \[ \] /);
  }
});

test('entering and exiting demo mode never writes vault files or plugin settings', async () => {
  const { plugin, files } = blankVault();
  const openedViews = [];
  let savedSettingsCount = 0;
  plugin.saveData = async () => { savedSettingsCount++; };
  plugin.app.workspace.getLeavesOfType = () => [];
  plugin.app.workspace.getLeaf = () => ({
    setViewState: async state => { openedViews.push(state); },
  });

  // Running Try sample command from a blank vault opens standalone demo view without creating any .md file
  await plugin.openDemo();
  assert.equal(files.size, 0);
  assert.equal(savedSettingsCount, 0);
  assert.equal(openedViews.length, 1);
  assert.equal(openedViews[0].type, DEMO_VIEW_TYPE);
  assert.equal(openedViews[0].active, true);

  // Entering and exiting demo inside an existing view restores real UI state and leaves vault/settings untouched
  const realFile = new TFile('Work.md', '- [ ] Real task 📅 2026-12-20\n');
  realFile.stat = { mtime: 1, size: realFile.content.length };
  files.set(realFile.path, realFile);
  plugin.app.vault.cachedRead = async file => file.content;

  const view = new TodaysHomeView({}, plugin, 'Todays Home.md');
  view.render = () => {};
  view.selectedDay = '2026-12-18';
  view.taskFilter = 'due';
  view.taskQuery = 'Real';
  view.taskMode = 'due';
  view.collapsedGroups = new Set(['dated']);

  await view.enterDemo('2026-12-17');
  assert.ok(view.demo);
  assert.equal(view.state.tasks.length, 3);
  assert.ok(!view.state.tasks.some(task => task.path === 'Work.md'));

  // Changing UI state during demo does not persist settings
  view.taskMode = 'due';
  view.collapsedGroups.add('Proposal.md');
  view.persistUiState();
  assert.equal(savedSettingsCount, 0);

  // Mutating demo notes in memory leaves real vault untouched
  view.demo.captureEvent({ day: '2026-12-17', text: 'Finish proposal', time: '10:15–10:45' });
  await view.refresh();
  assert.equal(view.state.selectedSchedule.length, 3);
  assert.equal(files.size, 1);
  assert.equal(files.get('Work.md').content, '- [ ] Real task 📅 2026-12-20\n');

  // Exiting demo restores real UI state and reloads real vault only
  await view.exitDemo();
  assert.equal(view.demo, null);
  assert.equal(view.selectedDay, '2026-12-18');
  assert.equal(view.taskFilter, 'due');
  assert.equal(view.taskQuery, 'Real');
  assert.equal(view.taskMode, 'due');
  assert.deepEqual(Array.from(view.collapsedGroups), ['dated']);
  assert.equal(view.state.tasks.length, 1);
  assert.equal(view.state.tasks[0].path, 'Work.md');
  assert.equal(files.size, 1);
  assert.equal(savedSettingsCount, 0);
});
