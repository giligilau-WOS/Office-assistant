'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

function createBaseSandbox() {
  const domValues = {};
  const sandbox = {
    console,
    Date,
    Math,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Set,
    Map,
    RegExp,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    window: null,
    document: {
      getElementById(id) {
        return id in domValues ? { value: domValues[id] } : null;
      },
      createElement() { return { id: '', textContent: '' }; },
      head: { appendChild() {} },
      querySelectorAll() { return []; }
    },
    _domValues: domValues,
    appData: {
      tables: {
        Projects: [],
        Project_Tasks: []
      }
    },
    nowStr: () => '2026-12-03T08:00:00Z',
    todayStr: () => '2026-12-03',
    toast: () => {},
    pushToCloud: async () => {},
    renderCurrentView: () => {},
    openModal: () => {},
    closeModal: () => {},
    getProjectTasks: (pid) => (sandbox.appData.tables.Project_Tasks || []).filter(
      t => t && t.is_deleted !== true && String(t.is_deleted).toLowerCase() !== 'true' && String(t.project_id) === String(pid)
    ),
    buildStandardStages: (opts) => {
      // Minimal base implementation matching index.html's non-maintenance fallback
      return [
        { stage_order: 1, stage_name: '開標與決標簽約', plan_start: opts.startDate || '2026-01-01', plan_end: '2026-01-15', status: '未開始', checklist_json: '[]' }
      ];
    },
    mshAddMonthsMinusOneDay: (s) => s,
    openProjectWizard: () => {},
    toggleMaintOptionsUI: () => {},
    submitNewProject: () => {},
    renderProjectDetailHTML: () => '',
    diffDays: (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000),
    addDays: (s, d) => { const dt = new Date(s); dt.setDate(dt.getDate() + d); return dt.toISOString().slice(0, 10); },
    esc: (s) => String(s || '')
  };
  sandbox.window = sandbox;
  return sandbox;
}

function loadMaintHelper(sandbox) {
  const code = fs.readFileSync(path.join(ROOT, 'src/engines/maint-schedule-helper.js'), 'utf8');
  vm.runInNewContext(code, sandbox, { filename: 'maint-schedule-helper.js' });
}

async function runTests() {
  let passed = 0;

  // Test 1: buildStandardStages generates 12 unique periods
  {
    const sb = createBaseSandbox();
    loadMaintHelper(sb);
    const stages = sb.buildStandardStages({
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      flags: { is_maintenance: true, maint_periods: 12 }
    });
    const periodNames = stages
      .map(s => s.stage_name)
      .filter(n => /第\s*\d+\s*期/.test(n));
    assert.strictEqual(periodNames.length, 12, 'Expected 12 period stages');
    assert.strictEqual(new Set(periodNames).size, 12, 'Expected 12 unique period names');
    passed++;
  }

  // Test 2: mshResizeBatchPeriods expand (4 -> 12)
  {
    const sb = createBaseSandbox();
    loadMaintHelper(sb);
    const pid = 'P-EXPAND';
    sb.appData.tables.Projects.push({ project_id: pid, start_date: '2026-01-01', orig_end_date: '2026-12-31' });
    for (let i = 1; i <= 4; i++) {
      sb.appData.tables.Project_Tasks.push({
        task_id: `TSK-000${i}`,
        project_id: pid,
        stage_order: i + 1,
        stage_name: `第 ${i} 期履約保養與分期核銷`,
        status: '未開始',
        is_deleted: false
      });
    }
    sb._mshBatchTargetIds = ['TSK-0001', 'TSK-0002', 'TSK-0003', 'TSK-0004'];
    sb._domValues['msh-b-count'] = '12';
    sb.mshRunBatchAutoFill = () => {};
    await sb.mshResizeBatchPeriods(pid);

    const active = sb.getProjectTasks(pid);
    assert.strictEqual(active.length, 12, 'Expected 12 active tasks after expand');
    const names = active.map(t => t.stage_name);
    assert.strictEqual(new Set(names).size, 12, 'Expected 12 unique period names after expand');
    passed++;
  }

  // Test 3: mshResizeBatchPeriods delete-then-resize (delete 第 3 期, resize to 12 -> no duplicate 第 12 期)
  {
    const sb = createBaseSandbox();
    loadMaintHelper(sb);
    const pid = 'P-GAP';
    sb.appData.tables.Projects.push({ project_id: pid, start_date: '2026-01-01', orig_end_date: '2026-12-31' });
    const ids = [];
    for (let i = 1; i <= 12; i++) {
      if (i === 3) continue; // 第 3 期 was deleted
      const tid = `TSK-${String(i).padStart(4, '0')}`;
      ids.push(tid);
      sb.appData.tables.Project_Tasks.push({
        task_id: tid,
        project_id: pid,
        stage_order: i + 1,
        stage_name: `第 ${i} 期履約保養與分期核銷`,
        status: '未開始',
        is_deleted: false
      });
    }
    sb._mshBatchTargetIds = ids;
    sb._domValues['msh-b-count'] = '12';
    sb.mshRunBatchAutoFill = () => {};
    await sb.mshResizeBatchPeriods(pid);

    const active = sb.getProjectTasks(pid);
    assert.strictEqual(active.length, 12, 'Expected 12 active tasks after gap fill');
    const names = active.map(t => t.stage_name);
    assert.strictEqual(new Set(names).size, 12, 'Expected no duplicate period names after gap fill');
    assert.ok(names.some(n => n.includes('第 3 期')), 'Expected missing 第 3 期 to be restored');
    passed++;
  }

  // Test 4: mshResizeBatchPeriods shrink (12 -> 6) removes excess from Project_Tasks
  {
    const sb = createBaseSandbox();
    loadMaintHelper(sb);
    const pid = 'P-SHRINK';
    sb.appData.tables.Projects.push({ project_id: pid, start_date: '2026-01-01', orig_end_date: '2026-12-31' });
    const ids = [];
    for (let i = 1; i <= 12; i++) {
      const tid = `TSK-${String(i).padStart(4, '0')}`;
      ids.push(tid);
      sb.appData.tables.Project_Tasks.push({
        task_id: tid,
        project_id: pid,
        stage_order: i + 1,
        stage_name: `第 ${i} 期履約保養與分期核銷`,
        status: '未開始',
        is_deleted: false
      });
    }
    sb._mshBatchTargetIds = ids;
    sb._domValues['msh-b-count'] = '6';
    sb.mshRunBatchAutoFill = () => {};
    await sb.mshResizeBatchPeriods(pid);

    assert.strictEqual(sb.appData.tables.Project_Tasks.length, 6, 'Expected excess tasks removed from Project_Tasks');
    passed++;
  }

  // Test 5: mshResizeBatchPeriods duplicate-cleanup (12 tasks with duplicate 第 5 期 -> deduplicated)
  {
    const sb = createBaseSandbox();
    loadMaintHelper(sb);
    const pid = 'P-DUP';
    sb.appData.tables.Projects.push({ project_id: pid, start_date: '2026-01-01', orig_end_date: '2026-12-31' });
    const ids = [];
    for (let i = 1; i <= 11; i++) {
      const tid = `TSK-${String(i).padStart(4, '0')}`;
      ids.push(tid);
      sb.appData.tables.Project_Tasks.push({
        task_id: tid,
        project_id: pid,
        stage_order: i + 1,
        stage_name: `第 ${i} 期履約保養與分期核銷`,
        status: '未開始',
        is_deleted: false
      });
    }
    // Add duplicate 第 5 期
    ids.push('TSK-0099');
    sb.appData.tables.Project_Tasks.push({
      task_id: 'TSK-0099',
      project_id: pid,
      stage_order: 6,
      stage_name: '第 5 期履約保養與分期核銷',
      status: '未開始',
      is_deleted: false
    });

    sb._mshBatchTargetIds = ids;
    sb._domValues['msh-b-count'] = '12';
    sb.mshRunBatchAutoFill = () => {};
    await sb.mshResizeBatchPeriods(pid);

    const active = sb.getProjectTasks(pid);
    assert.strictEqual(active.length, 12, 'Expected 12 active tasks after dedup + fill');
    const names = active.map(t => t.stage_name);
    assert.strictEqual(new Set(names).size, 12, 'Expected 12 unique period names after duplicate cleanup');
    passed++;
  }

  // Test 6: getTasksForProject & guards in projects-v2.js
  {
    const pv2Code = fs.readFileSync(path.join(ROOT, 'src/modules/projects-v2.js'), 'utf8');
    // Extract getTasksForProject
    const fnMatch = pv2Code.match(/function getTasksForProject\(projectId, allTasks\) \{[\s\S]*?\n  \}/);
    assert.ok(fnMatch, 'getTasksForProject should exist in projects-v2.js');
    const getTasksForProject = new Function('getStore', `${fnMatch[0]}; return getTasksForProject;`)(() => null);

    const tasks = [
      { task_id: 'TSK-1', project_id: 'P1', stage_order: 1, updated_at: '2026-01-01', is_deleted: false },
      { task_id: 'TSK-1', project_id: 'P1', stage_order: 1, updated_at: '2026-01-02', is_deleted: false },
      { task_id: 'TSK-2', project_id: 'P1', stage_order: 2, updated_at: '2026-01-01', is_deleted: 'true' },
      { task_id: 'TSK-3', project_id: 'P1', stage_order: 3, updated_at: '2026-01-01', is_deleted: true }
    ];
    const res = getTasksForProject('P1', tasks);
    assert.strictEqual(res.length, 1, 'Expected 1 deduplicated active task');
    assert.strictEqual(res[0].updated_at, '2026-01-02', 'Expected latest updated_at task kept');

    assert.ok(pv2Code.includes('pv2State._submittingGuided'), 'Expected _submittingGuided guard in projects-v2.js');
    assert.ok(pv2Code.includes('pv2State._initStagesLock'), 'Expected _initStagesLock guard in projects-v2.js');
    assert.ok(pv2Code.includes('getTasksForProject(pid).length > 0'), 'Expected active task check in init-default-stages');
    passed++;
  }

  console.log(`ALL ${passed} TESTS PASSED`);
}

runTests().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
