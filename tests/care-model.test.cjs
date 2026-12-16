const assert = require('node:assert/strict');
const { test } = require('node:test');
const Care = require('../care-model.js');

function act(state, action, id = '', values = {}, context = {}) {
  return Care.apply(state, {
    action, id, actor: state.role, dayId: state.activeScenarioId, ...context
  }, values);
}

const day = state => state.scenariosById[state.activeScenarioId];

test('family planning access limits both profile writes and wellbeing access', () => {
  assert.deepEqual(Care.roles.map(role => role.id), ['MM', 'family', 'noi', 'driver', 'provider']);
  for (const menu of ['dash', 'family', 'calendar', 'services', 'handover']) {
    assert.equal(Care.canOpen('family', menu), true);
  }
  assert.equal(Care.canOpen('family', 'wellbeing'), false);
  for (const role of ['noi', 'driver', 'provider']) {
    assert.equal(Care.canOpen(role, 'family'), false);
    assert.equal(Care.canOpen(role, 'wellbeing'), false);
    assert.equal(Care.canOpen(role, 'services'), true);
  }
  assert.equal(Care.canOpen('unknown', 'dash'), false);

  const state = Care.fresh();
  state.role = 'family';
  day(state).profiles.push({
    id: 'private-profile', name: 'Private name', relationship: 'Relative',
    notes: 'Private instructions', sharedSummary: 'Unshared summary', shared: false
  });
  const visible = Care.profilesFor(day(state), 'family');
  assert.ok(visible.some(person => person.name === 'Grandma'));
  assert.doesNotMatch(JSON.stringify(visible), /Private name|Private instructions|Unshared summary|"notes"/);
  assert.throws(() => act(state, 'profile', 'private-profile', { name: 'Changed' }), /access/i);
  assert.throws(() => act(state, 'ci', '', { Sleep: 'Good' }), /access/i);
  act(state, 'newEvent', '', { title: 'Family planning', start: '14:00', end: '14:30' });
  assert.equal(day(state).events.at(-1).title, 'Family planning');
});

test('a ride reply covers transport only and only the addressed driver can reply', () => {
  const state = Care.fresh();
  state.role = 'family';
  act(state, 'ask', 'tue-t1', { helper: 'driver', fit: true, instructions: 'Meet at the front entrance' });
  const request = day(state).requests[0];
  assert.equal(request.sender, 'family');
  assert.equal(Care.needsCoverage(day(state), day(state).tasks[0]), true);

  state.role = 'noi';
  assert.throws(() => act(state, 'accept', request.id), /access/i);
  assert.deepEqual(Care.tasksFor(day(state), 'noi'), []);

  state.role = 'driver';
  assert.deepEqual(Care.tasksFor(day(state), 'driver').map(task => task.id), ['tue-t1']);
  assert.equal(Care.tasksFor(day(state), 'driver')[0].instructions, 'Meet at the front entrance');
  assert.throws(() => act(state, 'report', 'tue-t1', { outcome: 'Completed', note: 'Pickup' }), /access/i);
  act(state, 'accept', request.id);
  assert.equal(Care.needsCoverage(day(state), day(state).tasks[0]), false);
  assert.equal(Care.needsCoverage(day(state), day(state).tasks[1]), true);
  assert.equal(day(state).tasks[0].progress, 'Not started');
  act(state, 'report', 'tue-t1', { outcome: 'Completed', note: 'Trip finished' });
  assert.equal(Care.reportsFor(day(state), 'driver', 'tue-t1')[0].note, 'Trip finished');
  assert.deepEqual(Care.reportsFor(day(state), 'noi', 'tue-t1'), []);
});

test('Family Member helper eligibility follows the task type and sender', () => {
  const state = Care.fresh();
  const tuesday = day(state);
  const [ride, , supervision] = tuesday.tasks;
  const candidates = (task, options) => Care.eligibleHelpers(tuesday, task, options).map(helper => helper.actor);
  assert.deepEqual(candidates(ride, { actor: 'MM' }), ['noi', 'driver', 'family']);
  assert.deepEqual(candidates({ ...ride, type: 'professional' }, { actor: 'MM' }), ['provider']);
  assert.deepEqual(candidates(supervision, { actor: 'MM', service: 'Home care & nursing' }), ['noi', 'provider']);
  assert.throws(() => act(state, 'ask', ride.id, { helper: 'family' }), /suitability/i);

  state.role = 'family';
  assert.deepEqual(candidates(ride, { actor: 'family' }), ['noi', 'driver']);
  assert.throws(() => act(state, 'ask', ride.id, { helper: 'family', fit: true }), /yourself/i);
  assert.deepEqual(tuesday.requests, []);

  state.role = 'MM';
  act(state, 'ask', ride.id, { helper: 'family', fit: true });
  const request = tuesday.requests[0];
  assert.throws(() => act(state, 'accept', request.id), /access/i);
  state.role = 'driver';
  assert.throws(() => act(state, 'decline', request.id), /access/i);
  assert.equal(request.status, 'pending');
  assert.equal(Care.needsCoverage(tuesday, ride), true);
});

test('Family Member helper availability is added to older saved days and existing records are preserved', () => {
  const saved = Care.fresh();
  act(saved, 'ask', 'tue-t1', { helper: 'driver', fit: true });
  for (const record of Object.values(saved.scenariosById)) delete record.helpers.family;
  const wednesday = saved.scenariosById.wed;
  wednesday.helpers.family = {
    name: 'Family Member', types: ['transport', 'accompaniment', 'supervision'],
    start: wednesday.date + 'T12:00:00+07:00', end: wednesday.date + 'T16:00:00+07:00'
  };
  saved.activeScenarioId = 'thu';

  const restored = Care.restore(saved);
  assert.equal(restored.activeScenarioId, 'thu');
  for (const record of Object.values(restored.scenariosById)) {
    const { family, ...otherHelpers } = record.helpers;
    const { family: savedFamily, ...savedHelpers } = saved.scenariosById[record.id].helpers;
    assert.deepEqual(otherHelpers, savedHelpers);
    assert.deepEqual(record.requests, saved.scenariosById[record.id].requests);
    assert.deepEqual(family, savedFamily || {
      name: 'Family Member', types: ['transport', 'accompaniment', 'supervision'],
      start: record.date + 'T09:00:00+07:00', end: record.date + 'T17:00:00+07:00'
    });
  }
  assert.equal(Object.hasOwn(saved.scenariosById.tue.helpers, 'family'), false);
});

test('provider suitability is explicit and stale replies cannot restore coverage', () => {
  const state = Care.fresh();
  act(state, 'ask', 'tue-t3', { helper: 'provider', instructions: 'Supervise at home' });
  const request = day(state).requests[0];
  state.role = 'provider';
  assert.throws(() => act(state, 'accept', request.id), /suitability/i);
  assert.equal(request.status, 'pending');
  act(state, 'accept', request.id, { fit: true });
  assert.equal(Care.needsCoverage(day(state), day(state).tasks[2]), false);
  state.role = 'MM';
  const task = day(state).tasks[2];
  act(state, 'edit', task.id, {
    recipient: task.recipient, type: task.type, location: task.location,
    instructions: task.instructions, start: '10:45', end: '12:00'
  });
  state.role = 'provider';
  assert.throws(() => act(state, 'accept', request.id), /access|stale/i);
  assert.equal(request.status, 'cancelled');
  assert.equal(Care.needsCoverage(day(state), task), true);
});

function legacyState() {
  const state = Care.fresh();
  state.version = 2;
  state.role = 'p2';
  for (const record of Object.values(state.scenariosById)) {
    const availability = record.helpers.provider || record.helpers.p2;
    record.helpers.p1 = { ...availability, name: 'Sample Provider 1' };
    record.helpers.p2 = { ...availability, name: 'Sample Provider 2' };
    delete record.helpers.provider;
    delete record.helpers.family;
    record.profiles = { Grandma: 'Legacy private note' };
  }
  const friday = state.scenariosById.fri;
  friday.requests[0].helper = friday.requests[0].responder = 'p2';
  friday.reports.push({ task: friday.tasks[0].id, author: 'Sample Provider 2', note: 'Earlier handover' });
  return state;
}

test('migrating older providers preserves the valid Friday plan and legacy notes', () => {
  const saved = legacyState();
  const restored = Care.restore(saved);
  assert.equal(restored.role, 'provider');
  assert.equal(restored.scenariosById.fri.reports[0].note, 'Earlier handover');
  const fri = restored.scenariosById.fri;
  assert.deepEqual(Object.keys(fri.helpers).sort(), ['driver', 'family', 'noi', 'provider']);
  assert.equal(Care.needsCoverage(fri, fri.tasks[0]), false);
  assert.equal(Care.reportsFor(fri, 'provider', fri.tasks[0].id)[0].note, 'Earlier handover');
  assert.equal(Care.profilesFor(fri, 'MM')[0].notes, 'Legacy private note');
  assert.deepEqual(Care.profilesFor(fri, 'family'), []);
  assert.equal(saved.role, 'p2');
});

test('migration flags overlapping former providers without erasing their responses', () => {
  const saved = legacyState();
  const fri = saved.scenariosById.fri;
  fri.tasks.push({ ...fri.tasks[0], id: 'fri-other', recipient: 'Grandma' });
  fri.requests.push({ ...fri.requests[0], id: 'fri-other-r', task: 'fri-other', helper: 'p1', responder: 'p1' });
  const migrated = Care.restore(saved).scenariosById.fri;
  assert.deepEqual(migrated.requests.map(request => request.status), ['accepted', 'accepted']);
  assert.ok(migrated.requests.every(request => request.needsReview));
  assert.ok(migrated.tasks.every(task => Care.needsCoverage(migrated, task)));
});

test('wrong day and invalid time ranges leave care records as entered', () => {
  const state = Care.fresh();
  const before = JSON.stringify(state);
  assert.throws(() => act(state, 'newEvent', '', { title: 'Visit', start: '12:00', end: '11:00' }), /after/i);
  assert.throws(() => act(state, 'newEvent', '', { title: 'Visit', start: '11:00', end: '12:00' }, { dayId: 'wed' }), /day/i);
  assert.equal(JSON.stringify(state), before);
});

test('follow-ups appear on the chosen demo day and link to the original task', () => {
  const state = Care.fresh();
  act(state, 'follow', 'tue-t3', {
    recipient: 'Grandpa', type: 'supervision', date: '2050-11-23',
    start: '14:00', end: '14:30', location: 'Home', instructions: 'Check remaining care'
  });
  assert.equal(day(state).tasks.length, 3);
  const follow = state.scenariosById.wed.tasks.at(-1);
  assert.equal(follow.start, '2050-11-23T14:00:00+07:00');
  assert.deepEqual(follow.followUpTo, { dayId: 'tue', taskId: 'tue-t3' });
});

test('an organizer cannot move a performed outcome to a different task scope', () => {
  const state = Care.fresh();
  state.activeScenarioId = 'fri';
  state.role = 'provider';
  act(state, 'report', 'fri-t1', { outcome: 'Completed', note: 'Finished supervising Grandpa' });
  state.role = 'family';
  assert.throws(() => act(state, 'edit', 'fri-t1', {
    recipient: 'Grandma', type: 'accompaniment', start: '11:00', end: '12:00', location: 'Clinic'
  }), /access|recorded/i);
  assert.equal(day(state).tasks[0].recipient, 'Grandpa');
  assert.equal(day(state).reports[0].note, 'Finished supervising Grandpa');
});

test('a custom rest form schedules the selected duration from the requested start', () => {
  const state = Care.fresh();
  state.activeScenarioId = 'fri';
  act(state, 'rest', '', { start: '13:15', duration: '45' });
  assert.deepEqual(day(state).rest, { start: '2050-11-25T13:15:00+07:00', end: '2050-11-25T14:00:00+07:00' });
});

test('a request for family or transport help needs a planner fit review before sending', () => {
  const state = Care.fresh();
  assert.throws(() => act(state, 'ask', 'tue-t1', { helper: 'driver' }), /suitability/i);
  assert.deepEqual(day(state).requests, []);
});

test('a simulated inquiry keeps its Find Care category and helper scope on retry', () => {
  const state = Care.fresh();
  assert.throws(() => act(state, 'service', 'Home care & nursing', {
    task: 'tue-t3', helper: 'family', fit: true
  }), /simulated service inquiry/i);
  act(state, 'service', 'Home care & nursing', { task: 'tue-t3', helper: 'provider' });
  const first = day(state).requests[0];
  assert.equal(first.service, 'Home care & nursing');
  state.role = 'provider';
  act(state, 'decline', first.id);
  state.role = 'MM';
  assert.throws(() => act(state, 'retry', first.id, { helper: 'family', fit: true }), /simulated service inquiry/i);
  act(state, 'retry', first.id, { helper: 'provider' });
  assert.equal(day(state).requests[1].service, 'Home care & nursing');
});

test('a corrupt saved profile list is rejected before attempting to render menus', () => {
  const saved = Care.fresh();
  saved.scenariosById.tue.profiles = null;
  assert.throws(() => Care.restore(saved), /unreadable/i);
});
