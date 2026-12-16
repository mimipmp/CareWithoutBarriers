(function (global) {
  'use strict';

  const roles = [
    { id: 'MM', name: 'Chiikawa', label: 'Chiikawa (Organizer)' },
    { id: 'family', name: 'Family Member', label: 'Family Member' },
    { id: 'noi', name: 'Aunt Noi', label: 'Aunt Noi (Backup)' },
    { id: 'driver', name: 'Driver', label: 'Driver' },
    { id: 'provider', name: 'Sample Provider', label: 'Sample Provider' }
  ];
  const roleById = new Map(roles.map(role => [role.id, role]));
  const menus = [
    { id: 'dash', label: 'Family Dashboard', group: 'Plan' },
    { id: 'family', label: 'Family', group: 'Plan' },
    { id: 'calendar', label: 'Smart Calendar', group: 'Plan' },
    { id: 'services', label: 'Find Care', group: 'Connect' },
    { id: 'handover', label: 'Handover', group: 'Support' },
    { id: 'wellbeing', label: 'My Wellbeing', group: 'Support' }
  ];
  const taskTypes = ['transport', 'accompaniment', 'supervision', 'professional'];
  const outcomes = ['Not started', 'In progress', 'Completed', 'Partly completed', 'Not completed', 'Uncertain'];
  const durations = [15, 30, 45, 60];
  const serviceTypes = new Map([
    ['Transport', ['transport']],
    ['Home care & nursing', ['supervision', 'professional']]
  ]);
  const storageKey = 'cwb2050:v3';
  const copy = value => JSON.parse(JSON.stringify(value));
  const time = stamp => stamp.slice(11, 16);
  const clockText = value => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
  const clockPattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  const now = () => new Date().toISOString();
  const id = () => global.crypto?.randomUUID?.() || String(Date.now()) + Math.random();
  const stamp = (date, clock) => date + 'T' + clock + ':00+07:00';
  const overlap = (a, b) => a.start < b.end && b.start < a.end;
  const minutes = ({ start, end }) => (Date.parse(end) - Date.parse(start)) / 60000;
  const roleName = actor => roleById.get(actor)?.name || 'Unknown role';
  const plansCare = actor => actor === 'MM' || actor === 'family';
  const legacyProvider = actor => actor === 'p1' || actor === 'p2';
  const currentActor = actor => legacyProvider(actor) ? 'provider' : actor;
  const activeRequest = request => request.status === 'pending' || request.status === 'accepted';

  function canOpen(actor, view) {
    if (!roleById.has(actor) || !menus.some(menu => menu.id === view)) return false;
    if (view === 'wellbeing') return actor === 'MM';
    if (view === 'family') return plansCare(actor);
    return true;
  }

  const scenarios = Object.fromEntries([
    ['mon', 'Monday', 'Routine appointment'],
    ['tue', 'Tuesday', 'Work and care overlap'],
    ['wed', 'Wednesday', 'Appropriate home help'],
    ['thu', 'Thursday', 'Time change'],
    ['fri', 'Friday', 'Handover'],
    ['sat', 'Saturday', 'Weekend respite'],
    ['sun', 'Sunday', 'Quiet planning day']
  ].map(([dayId, weekday, title], index) => {
    const date = '2050-11-' + (21 + index);
    return [dayId, { id: dayId, weekday, date, title }];
  }));

  function seed({ id: dayId, date }) {
    const at = clock => stamp(date, clock);
    const day = {
      id: dayId, date,
      tasks: [], events: [], requests: [], reports: [], rest: null, ci: {}, legacy: [],
      profiles: [
        ['chiikawa', 'Chiikawa', 'Primary caregiver', ''],
        ['grandma', 'Grandma', 'Grandparent', 'Clinic follow-up'],
        ['grandpa', 'Grandpa', 'Grandparent', 'Home supervision'],
        ['husband', 'Husband', 'Family member', ''],
        ['son', 'Son', 'Family member', '']
      ].map(([profileId, name, relationship, sharedSummary]) => ({
        id: profileId, name, relationship, sharedSummary, notes: sharedSummary,
        shared: true, source: 'Sample · unverified', updated: at('08:00')
      })),
      helpers: {
        noi: { name: 'Aunt Noi', types: taskTypes.slice(0, 3), start: at('09:30'), end: at(dayId === 'sat' ? '15:00' : '11:30') },
        driver: { name: 'Driver', types: ['transport'], start: at('08:00'), end: at('20:00') },
        provider: {
          name: 'Sample Provider', types: ['supervision', 'professional'],
          start: at(dayId === 'tue' ? '10:30' : '08:00'), end: at(dayId === 'tue' ? '12:00' : '20:00')
        },
        family: { name: roleName('family'), types: taskTypes.slice(0, 3), start: at('09:00'), end: at('17:00') }
      }
    };
    function task(recipient, type, start, end, bundle = '') {
      const record = {
        id: dayId + '-t' + (day.tasks.length + 1), recipient, type, start: at(start), end: at(end),
        bundle, version: 1, progress: 'Not started', location: type === 'supervision' ? 'Home' : 'Clinic',
        instructions: 'Follow the agreed fictional care instructions.',
        source: 'Sample · unverified', updated: at('08:00')
      };
      day.tasks.push(record);
      return record;
    }
    function event(title, start, end, links = []) {
      day.events.push({ id: dayId + '-e' + (day.events.length + 1), title, start: at(start), end: at(end), links });
    }
    function accept(record, helper) {
      day.requests.push({
        ...makeRequest(record, helper, 'MM', record.instructions, true, at('08:00')),
        id: dayId + '-r' + day.requests.length, status: 'accepted', responder: helper, responseAt: at('08:00')
      });
    }

    switch (dayId) {
      case 'mon':
        event('Grandma clinic', '10:00', '10:30', [task('Grandma', 'accompaniment', '09:45', '11:00').id]);
        break;
      case 'tue': {
        const ride = task('Grandma', 'transport', '09:30', '11:30', 'clinic');
        const escort = task('Grandma', 'accompaniment', '09:30', '11:30', 'clinic');
        task('Grandpa', 'supervision', '10:30', '12:00');
        event('Grandma clinic', '10:00', '11:00', [ride.id, escort.id]);
        event('Chiikawa work', '09:00', '11:00');
        break;
      }
      case 'wed':
        task('Grandpa', 'supervision', '10:30', '11:30');
        break;
      case 'thu': {
        const escort = task('Grandma', 'accompaniment', '09:30', '11:00');
        event('Grandma clinic', '10:00', '10:30', [escort.id]);
        accept(escort, 'noi');
        break;
      }
      case 'fri':
        accept(task('Grandpa', 'supervision', '09:30', '10:30'), 'provider');
        break;
      case 'sat':
        task('Grandpa', 'supervision', '13:00', '14:00');
        break;
      case 'sun':
        event('Chiikawa planning', '16:00', '16:30');
        break;
    }
    return day;
  }

  function fresh() {
    return {
      version: 3, activeScenarioId: 'tue', role: 'MM', view: 'dash',
      scenariosById: Object.fromEntries(Object.values(scenarios).map(scenario => [scenario.id, seed(scenario)]))
    };
  }

  const dayOf = state => state.scenariosById[state.activeScenarioId];
  const findTask = (day, taskId) => day.tasks.find(task => task.id === taskId);
  const findRequest = (day, requestId) => day.requests.find(request => request.id === requestId);
  const sameScope = (task, request) => task && !task.cancelled && request.version === task.version && request.type === task.type;
  const compatible = (task, other) => task.id === other.id || (
    task.bundle && task.bundle === other.bundle && task.recipient === other.recipient
  );

  function fitsWindow(day, task, helper) {
    const availability = day.helpers[helper];
    return availability && availability.types.includes(task.type) &&
      availability.start <= task.start && availability.end >= task.end;
  }

  function coverage(day, task) {
    if (!task || task.hold || task.cancelled) return [];
    return day.requests.filter(request => request.task === task.id && sameScope(task, request) &&
      request.status === 'accepted' && request.review === 'Confirmed' && !request.needsReview &&
      request.start <= task.start && request.end >= task.end && fitsWindow(day, task, request.helper) &&
      !day.requests.some(other => {
        if (other === request || other.helper !== request.helper || other.status !== 'accepted' || other.needsReview) return false;
        const otherTask = findTask(day, other.task);
        return sameScope(otherTask, other) && !compatible(task, otherTask) && overlap(task, otherTask);
      })
    );
  }

  const needsCoverage = (day, task) => !task.cancelled && task.progress !== 'Completed' && !coverage(day, task).length;
  const sharedDetails = (task, instructions) => ({ recipient: task.recipient, location: task.location, instructions });

  function makeRequest(task, helper, sender, instructions, confirmed, created = now()) {
    return {
      id: id(), task: task.id, helper, status: 'pending', version: task.version,
      start: task.start, end: task.end, type: task.type, share: sharedDetails(task, instructions),
      review: confirmed ? 'Confirmed' : 'Requires review', sender, at: created,
      ...(confirmed ? { reviewedBy: sender, reviewedAt: created } : {})
    };
  }

  function migrateDay(day) {
    const formerRequests = day.requests.filter(request => legacyProvider(request.helper));
    const openFormer = formerRequests.filter(request => activeRequest(request) && sameScope(findTask(day, request.task), request));
    const activeProviders = new Set(openFormer.map(request => request.helper));
    const preferred = activeProviders.size === 1 ? [...activeProviders][0] : 'p2';
    const { p1, p2, ...helpers } = day.helpers;
    if (p1 || p2) {
      const availability = (preferred === 'p1' ? p1 : p2) || p1 || p2;
      helpers.provider = { ...availability, name: 'Sample Provider', types: ['supervision', 'professional'] };
    }
    day.helpers = helpers;
    if (!Array.isArray(day.profiles)) {
      day.profiles = Object.entries(day.profiles || {}).map(([name, notes]) => ({
        id: id(), name, relationship: '', notes, sharedSummary: '', shared: false,
        source: 'Earlier demo · unverified'
      }));
    }

    for (const request of openFormer) {
      const task = findTask(day, request.task);
      const conflicts = openFormer.some(other => {
        if (other.helper === request.helper) return false;
        const otherTask = findTask(day, other.task);
        return other.task === request.task || (request.status === 'accepted' && other.status === 'accepted' &&
          !compatible(task, otherTask) && overlap(task, otherTask));
      });
      if (conflicts || (request.status === 'accepted' && !fitsWindow(day, task, 'provider'))) {
        request.needsReview = true;
      }
    }
    for (const request of day.requests) {
      const task = findTask(day, request.task);
      if (!request.share && sameScope(task, request)) {
        request.share = sharedDetails(task, request.helper === 'driver' ? '' : task.instructions);
      }
      if (legacyProvider(request.helper)) request.formerHelper = request.helper;
      request.helper = currentActor(request.helper);
      request.sender = currentActor(request.sender);
      if (request.responder) request.responder = currentActor(request.responder);
    }
    for (const report of day.reports) {
      const namedRole = roles.find(role => role.name === report.author)?.id;
      const former = { 'Sample Provider 1': 'p1', 'Sample Provider 2': 'p2' }[report.author];
      report.authorId = currentActor(report.authorId || namedRole || former);
    }
    return day;
  }

  function recordObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function readableDay(day, version) {
    if (!recordObject(day) || !recordObject(day.helpers) || !recordObject(day.ci) ||
        !['tasks', 'events', 'requests', 'reports', 'legacy'].every(key =>
          Array.isArray(day[key]) && (key === 'legacy' || day[key].every(recordObject)))) return false;
    const hasPeriod = entry => recordObject(entry) && typeof entry.start === 'string' && typeof entry.end === 'string' &&
      clockPattern.test(time(entry.start)) && clockPattern.test(time(entry.end));
    if (day.rest !== null && !hasPeriod(day.rest)) return false;
    if (![...day.tasks, ...day.events, ...day.requests, ...Object.values(day.helpers)].every(hasPeriod)) return false;
    if (!day.events.every(event => typeof event.title === 'string' && Array.isArray(event.links))) return false;
    if (version === 2 && recordObject(day.profiles)) return true;
    return Array.isArray(day.profiles) && day.profiles.every(profile => recordObject(profile) && typeof profile.name === 'string');
  }

  function restore(saved, legacy) {
    const state = fresh();
    if (saved == null) {
      if (legacy) {
        const tuesday = state.scenariosById.tue;
        tuesday.ci = legacy.ci || {};
        tuesday.legacy = [...(legacy.req || []), legacy.sr || {}];
        if (legacy.rest) tuesday.rest = { start: stamp(tuesday.date, '15:00'), end: stamp(tuesday.date, '15:30') };
      }
      return state;
    }
    if (![2, 3].includes(saved.version) || !saved.scenariosById) {
      throw new Error('Saved demo data is unreadable.');
    }
    for (const scenario of Object.values(scenarios)) {
      const day = saved.scenariosById[scenario.id];
      if (!readableDay(day, saved.version)) {
        throw new Error('Saved demo data is unreadable.');
      }
      const defaults = state.scenariosById[scenario.id];
      const record = { ...defaults, ...copy(day), id: scenario.id, date: scenario.date };
      if (!Object.hasOwn(record.helpers, 'family')) record.helpers.family = defaults.helpers.family;
      state.scenariosById[scenario.id] = saved.version === 2 ? migrateDay(record) : record;
    }
    state.activeScenarioId = Object.hasOwn(scenarios, saved.activeScenarioId) ? saved.activeScenarioId : 'tue';
    const actor = currentActor(saved.role);
    state.role = roleById.has(actor) ? actor : null;
    const savedView = saved.view === 'circle' ? 'calendar' : saved.view;
    state.view = canOpen(state.role, savedView) ? savedView : 'dash';
    return state;
  }

  function profilesFor(day, actor) {
    if (actor === 'MM') return day.profiles;
    if (actor !== 'family') return [];
    return day.profiles.filter(profile => profile.shared).map(({ id: profileId, name, relationship, sharedSummary }) => ({
      id: profileId, name, relationship, sharedSummary
    }));
  }

  function requestsFor(day, actor) {
    if (plansCare(actor)) return day.requests;
    return day.requests.filter(request => request.helper === actor);
  }

  function sharedRequest(day, actor, task) {
    if (!task) return undefined;
    const matching = requestsFor(day, actor).filter(request => request.task === task.id && request.share &&
      sameScope(task, request) && activeRequest(request) && !request.needsReview);
    return matching.find(request => request.status === 'accepted') || matching[0];
  }

  function tasksFor(day, actor) {
    if (plansCare(actor)) return day.tasks;
    return day.tasks.flatMap(task => {
      const request = sharedRequest(day, actor, task);
      if (!request) return [];
      return [{
        id: task.id, type: request.type, start: request.start, end: request.end,
        recipient: request.share.recipient, location: request.share.location, instructions: request.share.instructions,
        progress: request.status === 'accepted' ? task.progress : null, requestId: request.id
      }];
    });
  }

  function reportsFor(day, actor, taskId) {
    const reports = day.reports.filter(report => report.task === taskId);
    if (plansCare(actor)) return reports;
    const request = sharedRequest(day, actor, findTask(day, taskId));
    return request?.status === 'accepted' ? reports.filter(report => report.authorId === actor) : [];
  }

  function serviceTasks(day, category) {
    const types = serviceTypes.get(category) || [];
    return day.tasks.filter(task => !task.cancelled && task.progress !== 'Completed' && types.includes(task.type));
  }

  function helperRequestIssue(day, task, helper, { actor, service }) {
    if (helper === actor) return 'Choose someone other than yourself.';
    if (helper === 'family' && service) return 'Choose a different helper for this simulated service inquiry.';
    const types = day.helpers[helper]?.types;
    if (!Array.isArray(types) || !types.includes(task.type)) return 'This person cannot cover this type of task.';
    return '';
  }

  function eligibleHelpers(day, task, options = {}) {
    if (!task) return [];
    return Object.entries(day.helpers)
      .filter(([helper]) => !helperRequestIssue(day, task, helper, options))
      .map(([actor, helper]) => ({ actor, name: helper.name, available: fitsWindow(day, task, actor) }));
  }

  function weekSummary(state, actor) {
    if (actor !== 'MM') return [];
    return Object.values(state.scenariosById).map(day => {
      const intervals = day.tasks.filter(task => coverage(day, task).length).sort((a, b) => a.start.localeCompare(b.start));
      let lastEnd = '';
      let confirmed = 0;
      for (const interval of intervals) {
        if (interval.end <= lastEnd) continue;
        const start = interval.start < lastEnd ? lastEnd : interval.start;
        confirmed += minutes({ start, end: interval.end });
        lastEnd = interval.end;
      }
      return { id: day.id, confirmed, open: day.tasks.filter(task => needsCoverage(day, task)).length, rest: day.rest ? minutes(day.rest) : 0 };
    });
  }

  function restStatus(day, interval) {
    if (!interval || !interval.start.startsWith(day.date) || !interval.end.startsWith(day.date) ||
        !durations.includes(minutes(interval)) || day.events.some(event => event.title.startsWith('Chiikawa') && overlap(event, interval))) {
      return 'invalid';
    }
    return day.tasks.some(task => needsCoverage(day, task) && overlap(task, interval)) ? 'tentative' : 'reserved';
  }

  function restOptions(day, duration) {
    const options = [];
    if (!durations.includes(duration)) return options;
    for (let start = 8 * 60; start + duration <= 20 * 60 && options.length < 3; start += 15) {
      const slot = { start: stamp(day.date, clockText(start)), end: stamp(day.date, clockText(start + duration)) };
      if (restStatus(day, slot) === 'reserved') options.push(slot);
    }
    return options;
  }

  function actionTask(day, action, targetId) {
    if (['accept', 'decline', 'retry', 'cancel'].includes(action)) return findTask(day, findRequest(day, targetId)?.task);
    if (['ask', 'edit', 'cancelTask', 'review', 'report', 'follow'].includes(action)) return findTask(day, targetId);
    return undefined;
  }

  function canAct(state, action, targetId = '') {
    const day = dayOf(state);
    const actor = state.role;
    if (!day || !roleById.has(actor)) return false;
    const task = actionTask(day, action, targetId);
    const request = findRequest(day, targetId);
    switch (action) {
      case 'profile':
        return actor === 'MM' && (!targetId || day.profiles.some(profile => profile.id === targetId));
      case 'rest': case 'quickRest': case 'removeRest': case 'ci': case 'clearCi': case 'recover':
        return actor === 'MM';
      case 'accept': case 'decline':
        return !!request && request.helper === actor && request.status === 'pending' &&
          sameScope(task, request) && !!request.share && !request.needsReview &&
          (action === 'decline' || (!task.hold && (actor === 'provider' || request.review === 'Confirmed')));
      case 'availability':
        return Object.hasOwn(day.helpers, actor);
      case 'report':
        return !!task && task.progress !== 'Completed' &&
          (plansCare(actor) || coverage(day, task).some(arrangement => arrangement.helper === actor));
      case 'ask':
        return plansCare(actor) && !!task && !task.cancelled && task.progress !== 'Completed' && !task.hold;
      case 'retry':
        return plansCare(actor) && !!task && !task.cancelled && task.progress !== 'Completed' &&
          !task.hold && ['declined', 'cancelled'].includes(request?.status);
      case 'cancel':
        return plansCare(actor) && !!request && activeRequest(request);
      case 'edit':
        // A new scope belongs on a follow-up so performed work keeps its original context.
        return plansCare(actor) && !!task && !task.cancelled && task.progress === 'Not started' &&
          !day.reports.some(report => report.task === task.id);
      case 'cancelTask':
        return plansCare(actor) && !!task && !task.cancelled;
      case 'review':
        return plansCare(actor) && !!task && task.hold && !task.cancelled;
      case 'follow':
        return plansCare(actor) && !!task;
      case 'event':
        return plansCare(actor) && day.events.some(event => event.id === targetId);
      case 'service':
        return plansCare(actor) && serviceTypes.has(targetId);
      case 'newTask': case 'newEvent': case 'reset':
        return plansCare(actor);
      default:
        return false;
    }
  }

  class FieldError extends Error {
    constructor(field, message) {
      super(message);
      this.field = field;
    }
  }
  const clean = value => String(value ?? '').trim();
  function required(fields, key, message) {
    const value = clean(fields[key]);
    if (!value) throw new FieldError(key, message);
    return value;
  }

  function period(date, fields) {
    const start = required(fields, 'start', 'Enter a start time.');
    const end = required(fields, 'end', 'Enter an end time.');
    if (!clockPattern.test(start)) throw new FieldError('start', 'Enter a valid start time.');
    if (!clockPattern.test(end) || end <= start) throw new FieldError('end', 'End time must be after the start time.');
    return { start: stamp(date, start), end: stamp(date, end) };
  }

  function taskFields(date, fields) {
    const recipient = required(fields, 'recipient', 'Enter the person who needs care.');
    if (!taskTypes.includes(fields.type)) throw new FieldError('type', 'Choose the type of care needed.');
    return {
      recipient, type: fields.type, ...period(date, fields),
      location: clean(fields.location), instructions: clean(fields.instructions)
    };
  }

  function invalidate(day, task, at) {
    task.version++;
    day.requests.filter(request => request.task === task.id && activeRequest(request)).forEach(request => {
      Object.assign(request, { status: 'cancelled', reason: 'Task changed', changedAt: at });
    });
  }

  function sendRequest(day, actor, task, fields, previous, at, service = previous?.service) {
    const helper = required(fields, 'helper', 'Choose a helper or sample provider.');
    const issue = helperRequestIssue(day, task, helper, { actor, service });
    if (issue) throw new FieldError('helper', issue);
    if (task.hold || task.cancelled || task.progress === 'Completed') throw new Error('This task is no longer open for requests.');
    if (day.requests.some(request => request.task === task.id && request.helper === helper && activeRequest(request))) {
      throw new FieldError('helper', 'There is already an active arrangement with this person.');
    }
    const plannerReviewed = helper !== 'provider' && fields.fit === true;
    if (helper !== 'provider' && !plannerReviewed) throw new FieldError('fit', 'Confirm the helper’s suitability before sending.');
    const request = makeRequest(task, helper, actor, clean(fields.instructions), plannerReviewed, at);
    if (service) request.service = service;
    if (previous) request.retry = previous.id;
    day.requests.push(request);
  }

  function apply(state, context, fields = {}) {
    const { action, id: targetId, actor, dayId, version } = context;
    const day = dayOf(state);
    if (dayId !== day.id || actor !== state.role) throw new Error('The selected role or demo day changed. Open the form again.');
    if (!canAct(state, action, targetId)) throw new Error('Access denied or this action is no longer available.');
    if (['newTask', 'edit', 'newEvent', 'event'].includes(action) && fields.date && fields.date !== day.date) {
      throw new FieldError('date', 'Choose the demo day before opening this form.');
    }
    const request = findRequest(day, targetId);
    const task = action === 'service' ? findTask(day, fields.task) : actionTask(day, action, targetId);
    if (version != null && task?.version !== version) throw new Error('This task changed. Open the form again.');
    const at = now();

    switch (action) {
      case 'ask': case 'retry':
        sendRequest(day, actor, task, fields, action === 'retry' ? request : null, at);
        return;
      case 'service':
        if (!serviceTasks(day, targetId).includes(task)) throw new FieldError('task', 'Choose a task that matches this service.');
        sendRequest(day, actor, task, fields, null, at, targetId);
        return;
      case 'accept': {
        const fit = actor === 'provider' ? fields.fit === true : request.review === 'Confirmed';
        if (!fit) throw new FieldError('fit', 'Confirm suitability before accepting this request.');
        const accepted = { ...request, status: 'accepted', review: 'Confirmed', responder: actor, responseAt: at };
        if (actor === 'provider') Object.assign(accepted, { reviewedBy: actor, reviewedAt: at });
        const proposed = { ...day, requests: day.requests.map(item => item === request ? accepted : item) };
        if (!coverage(proposed, task).includes(accepted)) throw new Error('Availability or an overlapping assignment prevents full coverage.');
        Object.assign(request, accepted);
        return;
      }
      case 'decline':
        Object.assign(request, { status: 'declined', responder: actor, responseAt: at, reason: clean(fields.reason) });
        return;
      case 'cancel':
        Object.assign(request, { status: 'cancelled', reason: clean(fields.reason) || 'Cancelled by ' + roleName(actor), changedAt: at, changedBy: actor });
        return;
      case 'cancelTask':
        task.cancelled = required(fields, 'reason', 'Enter why the task is no longer required.');
        invalidate(day, task, at);
        task.updated = at;
        return;
      case 'edit': {
        const fieldsToSave = taskFields(day.date, fields);
        if (Object.keys(fieldsToSave).some(key => task[key] !== fieldsToSave[key])) {
          if (task.recipient !== fieldsToSave.recipient || task.type !== fieldsToSave.type) task.bundle = '';
          Object.assign(task, fieldsToSave, { updated: at, hold: false });
          invalidate(day, task, at);
        }
        return;
      }
      case 'review':
        task.hold = false;
        return;
      case 'event': case 'newEvent': {
        const title = required(fields, 'title', 'Enter an event name.');
        const dates = period(day.date, fields);
        if (action === 'newEvent') {
          day.events.push({ id: id(), title, ...dates, links: [] });
        } else {
          const event = day.events.find(item => item.id === targetId);
          const timeChanged = event.start !== dates.start || event.end !== dates.end;
          Object.assign(event, { title, ...dates });
          if (timeChanged) day.tasks.filter(item => event.links.includes(item.id)).forEach(item => { item.hold = true; });
        }
        return;
      }
      case 'newTask': case 'follow': {
        const targetDay = action === 'follow'
          ? Object.values(state.scenariosById).find(item => item.date === fields.date) : day;
        if (!targetDay) throw new FieldError('date', 'Choose a date in the demo week.');
        const values = taskFields(targetDay.date, fields);
        targetDay.tasks.push({
          id: id(), ...values, version: 1, progress: 'Not started', source: 'Family-entered · unverified', updated: at,
          ...(action === 'follow' ? { followUpTo: { dayId: day.id, taskId: task.id } } : {})
        });
        return;
      }
      case 'profile': {
        const name = required(fields, 'name', 'Enter a name.');
        if (day.profiles.some(item => item.id !== targetId && item.name.toLowerCase() === name.toLowerCase())) {
          throw new FieldError('name', 'A profile with this name already exists.');
        }
        const values = {
          name, relationship: clean(fields.relationship), notes: clean(fields.notes),
          sharedSummary: clean(fields.sharedSummary), shared: fields.shared === true,
          source: 'Family-entered · unverified', updated: at
        };
        const profile = day.profiles.find(item => item.id === targetId);
        if (profile) Object.assign(profile, values);
        else day.profiles.push({ id: id(), ...values });
        return;
      }
      case 'report': {
        if (!outcomes.includes(fields.outcome)) throw new FieldError('outcome', 'Choose a care outcome.');
        const note = required(fields, 'note', 'Describe what happened or why the outcome is changing.');
        const earlier = reportsFor(day, actor, task.id).at(-1);
        day.reports.push({
          id: id(), task: task.id, author: roleName(actor), authorId: actor, outcome: fields.outcome,
          note, at, careTime: clean(fields.careTime) || 'Unknown', remaining: clean(fields.remaining) || 'Review',
          ...(earlier?.id ? { correctionOf: earlier.id } : {})
        });
        task.progress = fields.outcome;
        return;
      }
      case 'availability':
        Object.assign(day.helpers[actor], period(day.date, fields));
        return;
      case 'quickRest': {
        const slot = restOptions(day, Number(targetId))[0];
        if (!slot) throw new Error('No available break of that length.');
        day.rest = slot;
        return;
      }
      case 'rest': {
        const start = required(fields, 'start', 'Enter a start time.');
        if (!clockPattern.test(start)) throw new FieldError('start', 'Enter a valid start time.');
        const duration = Number(fields.duration);
        if (!durations.includes(duration)) throw new FieldError('duration', 'Choose a 15, 30, 45 or 60 minute break.');
        const end = Number(start.slice(0, 2)) * 60 + Number(start.slice(3)) + duration;
        if (end >= 24 * 60) throw new FieldError('duration', 'Choose a break that ends on the selected demo day.');
        const slot = { start: stamp(day.date, start), end: stamp(day.date, clockText(end)) };
        if (restStatus(day, slot) === 'invalid') throw new FieldError('start', 'This break overlaps an organizer commitment.');
        day.rest = slot;
        return;
      }
      case 'removeRest':
        day.rest = null;
        return;
      case 'ci':
        day.ci = Object.fromEntries(['Sleep', 'Energy', 'Stress'].map(key => [key, clean(fields[key])]).filter(([, value]) => value));
        return;
      case 'clearCi':
        day.ci = {};
        return;
      case 'reset': {
        const restored = seed(scenarios[day.id]);
        if (actor === 'family') {
          Object.assign(restored, { profiles: day.profiles, rest: day.rest, ci: day.ci });
        }
        state.scenariosById[day.id] = restored;
        state.view = 'dash';
        return;
      }
      default:
        throw new Error('This action is not available.');
    }
  }

  const model = {
    roles, menus, scenarios, taskTypes, outcomes, durations, storageKey,
    fresh, restore, dayOf, roleName, plansCare, time, canOpen, canAct, actionTask,
    profilesFor, tasksFor, requestsFor, reportsFor, eligibleHelpers, serviceTasks,
    coverage, needsCoverage, weekSummary, restStatus, restOptions, minutes, apply
  };
  if (typeof module !== 'undefined') module.exports = model;
  else global.CareModel = model;
})(globalThis);
