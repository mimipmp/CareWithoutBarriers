(function () {
  'use strict';

  const Care = globalThis.CareModel;
  const Auth = globalThis.CareAuth;
  const page = document.querySelector('#page');
  const nav = document.querySelector('#care-nav');
  const daySelect = document.querySelector('#day');
  const feedback = document.querySelector('#feedback');
  const resetButton = document.querySelector('[data-a="reset"]');
  const publicHome = document.querySelector('#public-home');
  const loginScreen = document.querySelector('#login-screen');
  const workspace = document.querySelector('#care-workspace');
  const loginForm = document.querySelector('#login-form');
  const usernameInput = document.querySelector('#login-username');
  const passwordInput = document.querySelector('#login-password');
  const passwordToggle = document.querySelector('#toggle-password');
  const loginError = document.querySelector('#login-error');
  const accountName = document.querySelector('#account-name');
  const accountRole = document.querySelector('#account-role');
  const skipLink = document.querySelector('.skip-link');

  const services = [
    ['Teleconsultation', 'MorDee (หมอดี)', 'Consult doctors and specialists online through the MorDee app.', 'https://mordeeapp.com/en/medical', 'Thailand'],
    ['Teleconsultation', 'BeDee by BDMS', 'Book an online video consultation with a doctor through the BeDee app.', 'https://www.bedee.com/teleconsultation', 'Thailand'],
    ['Home care & nursing', 'Health at Home', 'Find an in-home caregiver to help an older adult or patient with daily activities and supervision.', 'https://healthathome.in.th/', 'Thailand'],
    ['Home care & nursing', 'Samitivej Care Plus @ Home — Srinakarin', 'Arrange home nursing visits for specific services such as wound care or blood collection.', 'https://www.samitivejhospitals.com/th/page/samitivej-care-home-snh', 'Thailand'],
    ['Transport', 'Welcab Together', 'Rent a wheelchair van with a driver for planned hospital visits and other trips.', 'https://welcabtogether.com/wheelchair-van/', 'Thailand'],
    ['Transport', 'SkyLife Welcab', 'Arrange a vehicle with a driver and wheelchair lift for travel to a scheduled appointment.', 'https://skylife.co.th/%E0%B8%A3%E0%B8%96-welcab/', 'Thailand'],
    ['Caregiver support', 'Alzheimer’s Disease and Related Disorders Association (สมาคมผู้ดูแลผู้ป่วยสมองเสื่อม)', 'Find advice, resources, and support activities for families caring for someone with dementia.', 'https://www.azthai.org/', 'Thailand'],
    ['Caregiver support', 'Thai Elderly Care — Department of Older Persons', 'Explore an 18-hour online course on basic elder care for family caregivers and volunteers.', 'https://thaielderlycare.dop.go.th/about', 'Thailand'],
    ['Teleconsultation', 'Japan International Clinic', 'Information about the clinic’s English-language care and online consultation options.', 'https://japan-international-clinic.com/en/', 'Japan'],
    ['Teleconsultation', 'Globe Clinic — Online Consultation', 'Information about booking an online consultation with Globe Clinic.', 'https://www.globe-clinic.jp/online-consultation/', 'Japan'],
    ['Home care & nursing', 'Nichii Care — Home Care', 'Information about home care services from Nichii.', 'https://www.nichii-kaigo.jp/service/homecare/', 'Japan'],
    ['Home care & nursing', 'Sompo Care — Home Nursing', 'Information about in-home nursing care from Sompo Care.', 'https://www.sompocare.com/service/zaitaku/care/home-nursing/', 'Japan'],
    ['Transport', 'Nihon Kotsu Taxi — Accessible Taxi', 'Information about taxi services for passengers with disabilities.', 'https://www.nihon-kotsu-taxi.jp/barrier/disability/', 'Japan'],
    ['Transport', 'Uber Assist (Japan)', 'Information about Uber rides with extra assistance for riders who need it.', 'https://www.uber.com/jp/en/ride/assist/', 'Japan'],
    ['Caregiver support', 'Alzheimer’s Association Japan (認知症の人と家族の会)', 'Find support and resources for people with dementia and their families.', 'https://alzheimer.or.jp/', 'Japan'],
    ['Caregiver support', 'Japan Carers Association (日本ケアラー連盟)', 'Find information and advocacy resources for family carers.', 'https://carersjapan.com/', 'Japan'],
    ['Caregiver support', 'Community General Support Centres (地域包括支援センター)', 'Official Ministry of Health, Labour and Welfare information about local centres that advise older residents and their carers.', 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000076236_00003.html', 'Japan']
  ];

  const categories = ['All', 'Teleconsultation', 'Home care & nursing', 'Transport', 'Caregiver support'];
  const categoryColors = {
    Teleconsultation: ['#E9EEFF', '#1C3177'],
    'Home care & nursing': ['#DFF3EE', '#14574D'],
    Transport: ['#FFF0D6', '#6B4000'],
    'Caregiver support': ['#F0E8FA', '#542B78']
  };
  const demoServices = [
    ['Teleconsultation', 'Remote follow-up'], ['Home care & nursing', 'Sample home support'],
    ['Transport', 'Accessible transport'], ['Caregiver support', 'Companion call']
  ];
  const requestLabels = { pending: 'Awaiting reply', accepted: 'Accepted', declined: 'Declined', cancelled: 'Cancelled' };
  const statusTone = new Map([
    ['In progress', 'active'],
    ['Awaiting reply', 'warning'], ['Requires review', 'warning'], ['Partly completed', 'warning'], ['Uncertain', 'warning'],
    ['Accepted', 'success'], ['Coverage confirmed', 'success'], ['Confirmed', 'success'], ['Completed', 'success'], ['Reserved', 'success'],
    ['Needs coverage', 'danger'], ['Declined', 'danger'], ['Not suitable', 'danger'], ['Not completed', 'danger']
  ]);
  const rolesHome = { noi: 'My Care Tasks', driver: 'My Trips', provider: 'My Service Tasks' };
  const requestsRoute = 'calendar/requests';
  const requestsHash = '#' + requestsRoute;
  const isRequestsRoute = view => view === requestsRoute || view === 'circle';

  let state;
  let account = null;
  let screen = 'home';
  let atCalendarRequests = false;
  let rawSaved = null;
  let recoveryNeeded = false;
  let loadMessage = '';
  let category = 'All';
  let country = 'All';
  const countries = ['All', 'Thailand', 'Japan'];
  let editor;
  let feedbackTimer;

  function sessionStore() {
    try { return window.sessionStorage; } catch { return null; }
  }

  const sessionUser = () => Auth.currentUser(sessionStore());
  const hasActiveSession = () => !!account && !!state && sessionUser()?.id === account.id && state.role === account.roleId;

  function serializeCare(value) {
    // Saved care records are shared across demo accounts, never an identity source.
    const { role, view, ...data } = value;
    return JSON.stringify(data);
  }

  function loadCare(user) {
    rawSaved = null;
    recoveryNeeded = false;
    loadMessage = '';
    category = 'All';
    country = 'All';
    let savedRequestsView = false;
    try {
      rawSaved = localStorage.getItem(Care.storageKey);
      const previous = rawSaved === null ? localStorage.getItem('cwb2050:v2') : null;
      const legacy = rawSaved === null && previous === null ? localStorage.getItem('cwb2050') : null;
      const saved = JSON.parse(rawSaved ?? previous);
      const legacyData = JSON.parse(legacy);
      state = Care.restore(saved, legacyData);
      savedRequestsView = isRequestsRoute((saved ?? legacyData)?.view);
      if (rawSaved === null && (previous !== null || legacy !== null)) {
        try {
          const migrated = serializeCare(state);
          localStorage.setItem(Care.storageKey, migrated);
          rawSaved = migrated;
        } catch {
          loadMessage = 'The earlier demo was loaded. Changes can be kept once browser storage is available.';
        }
      }
    } catch {
      recoveryNeeded = true;
      state = Care.fresh();
    }
    state.role = user.roleId;
    state.view = 'dash';
    return savedRequestsView;
  }

  const day = () => Care.dayOf(state);
  const planner = () => Care.plansCare(state.role);
  const organizer = () => state.role === 'MM';
  const timeRange = item => Care.time(item.start) + '–' + Care.time(item.end);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
  const panel = body => '<article class="panel">' + body + '</article>';
  const chip = (key, label = key) => `<span class="status status--${statusTone.get(key) || 'neutral'}">${esc(label)}</span>`;
  const button = (action, id, label, className = '') =>
    `<button type="button" class="button ${className}" data-a="${action}" data-id="${esc(id)}">${esc(label)}</button>`;
  const allowedButton = (action, id, label, className) =>
    Care.canAct(state, action, id) ? button(action, id, label, className) : '';
  const actions = (...items) => items.some(Boolean) ? '<div class="actions no-print">' + items.filter(Boolean).join('') + '</div>' : '';
  const requestIsOpen = request => ['pending', 'accepted'].includes(request.status);
  const requestNeedsReview = request => requestIsOpen(request) && request.needsReview;
  const requestChip = request => chip(requestLabels[request.status] || request.status);
  const currentTasks = () => Care.tasksFor(day(), state.role);
  const currentRequests = () => Care.requestsFor(day(), state.role);
  const taskById = taskId => day().tasks.find(task => task.id === taskId);
  const requestById = requestId => day().requests.find(request => request.id === requestId);
  const restLabel = () => Care.restStatus(day(), day().rest) === 'reserved' ? 'Reserved' : 'Needs coverage';

  function say(message) {
    feedback.textContent = message;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => { feedback.textContent = ''; }, 4400);
  }

  function save(change) {
    if (!hasActiveSession()) throw new Error('Your login session has ended. Log in again.');
    let current;
    try {
      current = localStorage.getItem(Care.storageKey);
    } catch {
      throw new Error('Browser storage is unavailable. Your changes were not saved.');
    }
    if (rawSaved !== current) throw new Error('The demo changed in another tab. Refresh this page to review the latest records before saving.');
    const draft = JSON.parse(JSON.stringify(state));
    const next = change(draft) || draft;
    next.role = account.roleId;
    if (!Care.canOpen(next.role, next.view)) next.view = 'dash';
    const serialized = serializeCare(next);
    try {
      localStorage.setItem(Care.storageKey, serialized);
    } catch {
      throw new Error('Browser storage could not save this change. Try again after checking storage.');
    }
    state = next;
    rawSaved = serialized;
  }

  function changeContext(change) {
    try {
      save(change);
      syncUrl();
      render(true);
    } catch (error) {
      daySelect.value = state.activeScenarioId;
      syncUrl();
      say(error.message);
    }
  }

  function pageFor(view) {
    return Care.canOpen(state.role, view) ? view : 'dash';
  }

  function syncUrl() {
    const hash = state.view === 'calendar' && atCalendarRequests ? requestsHash : '#' + state.view;
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }

  function focusView() {
    const selector = state.view === 'calendar' && atCalendarRequests ? '#calendar-requests-heading' : 'h1';
    page.querySelector(selector)?.focus();
  }

  function chrome() {
    accountName.textContent = account.displayName;
    accountRole.textContent = account.role;
    daySelect.value = state.activeScenarioId;
    daySelect.disabled = recoveryNeeded || !state.role;
    resetButton.hidden = recoveryNeeded || !Care.canAct(state, 'reset');
    document.querySelector('[data-a="print"]').hidden = recoveryNeeded || !state.role;
    const scenario = Care.scenarios[state.activeScenarioId];
    document.querySelector('.scenario').textContent =
      (planner() ? 'Chiikawa’s Family' : Care.roleName(state.role)) + ' · ' + scenario.weekday + ' Demo';

    const permitted = recoveryNeeded ? [] : Care.menus.filter(menu => Care.canOpen(state.role, menu.id));
    nav.innerHTML = `<div class="nav-group"><ul>${permitted.map(menu =>
      `<li><a class="nav-link" href="#${menu.id}"${menu.id === state.view ? ' aria-current="page"' : ''}>${menu.label}</a></li>`
    ).join('')}</ul></div>`;
  }

  function coverageChip(task) {
    if (task.cancelled) return chip('No longer required');
    const confirmed = Care.coverage(day(), task);
    if (confirmed.length) return chip('Coverage confirmed', 'Coverage confirmed: ' + confirmed.map(item => Care.roleName(item.helper)).join(', '));
    return Care.needsCoverage(day(), task) ? chip('Needs coverage') : '';
  }

  function restCard() {
    return organizer() && day().rest
      ? panel(`<h3>Rest block</h3><p>${timeRange(day().rest)} · ${chip(restLabel())}</p>`) : '';
  }

  function taskCard(task) {
    let status;
    let note = '';
    let reviewArrangements = false;
    if (planner()) {
      const requests = currentRequests().filter(request => request.task === task.id);
      status = coverageChip(task) + (task.progress ? ' ' + chip(task.progress) : '');
      if (requests.some(request => request.status === 'pending' && !request.needsReview)) status += ' ' + chip('Awaiting reply');
      if (task.hold || requests.some(requestNeedsReview)) {
        status += ' ' + chip('Requires review');
        note = task.hold ? 'The appointment changed. Review the assistance period.' : 'Review arrangements from the earlier provider records.';
      } else if (Care.coverage(day(), task).length > 1) {
        note = 'More than one helper has confirmed.';
        reviewArrangements = true;
      }
    } else {
      const request = requestById(task.requestId);
      const confirmed = Care.coverage(day(), taskById(task.id)).includes(request);
      status = (confirmed ? chip('Coverage confirmed') : requestChip(request)) +
        (task.progress ? ' ' + chip(task.progress) : '');
      if (request.status === 'accepted' && !confirmed) {
        status += ' ' + chip('Requires review');
        note = 'Check this arrangement with the organizer.';
      }
    }
    return panel(`<h3>${esc(task.recipient)} · ${esc(task.type)}</h3>
      <p>${esc(task.start.slice(0, 10))} · ${timeRange(task)}${task.location ? ' · ' + esc(task.location) : ''}</p>
      ${task.instructions ? '<p>' + esc(task.instructions) + '</p>' : ''}
      ${planner() && task.source ? '<p class="meta">' + esc(task.source) + ' · Updated ' + esc(task.updated) + '</p>' : ''}
      <div class="status-list">${status}</div>${note ? '<p class="meta">' + esc(note) + '</p>' : ''}
      ${reviewArrangements ? `<p><a href="${requestsHash}">Review arrangements in Smart Calendar</a></p>` : ''}
      ${planner() && !task.cancelled && !Care.canAct(state, 'edit', task.id)
        ? '<p class="meta">Care has been recorded. Use <a href="#handover">Handover</a> to correct it or schedule a follow-up.</p>' : ''}
      ${actions(allowedButton('edit', task.id, 'Edit task'), allowedButton('ask', task.id, 'Review and request help'),
        allowedButton('cancelTask', task.id, 'Cancel task'), allowedButton('review', task.id, 'Confirm assistance period'))}`);
  }

  function taskCards(tasks = currentTasks(), empty = 'No shared care tasks for this demo day.') {
    return tasks.map(taskCard).join('') || panel(empty);
  }

  function dashboard() {
    if (!planner()) {
      const pending = currentRequests().filter(request => request.status === 'pending' && !request.needsReview).length;
      return `<section class="panel"><h2>Requests awaiting your reply</h2><p>${pending}</p>
        <a class="button" href="${requestsHash}">View my requests</a></section>${taskCards()}`;
    }
    const gaps = day().tasks.filter(task => Care.needsCoverage(day(), task));
    const pending = currentRequests().filter(request => request.status === 'pending' && !request.needsReview).length;
    const agenda = [...day().events, ...day().tasks].sort((a, b) => a.start.localeCompare(b.start));
    return `<section class="coverage${gaps.length ? '' : ' coverage--clear'}"><div>
      <p class="eyebrow">Care coverage</p><h2>${gaps.length ? gaps.length + (gaps.length === 1 ? ' task needs' : ' tasks need') + ' a caregiver' : 'No uncovered care tasks'}</h2>
      <p>Coverage is confirmed once an eligible caregiver accepts and is available.</p>
      <a class="button button--primary no-print" href="#calendar">Review Coverage</a></div>
      <ul class="coverage-list">${gaps.map(task => `<li><strong>${esc(task.recipient)} · ${esc(task.type)}</strong>
        <span class="meta">${timeRange(task)}</span>${chip('Needs coverage')}</li>`).join('')}</ul></section>
      <dl class="metrics"><div class="metric"><dt>Scheduled activities</dt><dd>${day().events.length}</dd></div>
      <div class="metric"><dt>Care requests awaiting reply</dt><dd>${pending}</dd></div>
      ${organizer() ? `<div class="metric"><dt>Reserved rest</dt><dd>${day().rest && restLabel() === 'Reserved' ? Care.minutes(day().rest) : 0} min</dd></div>` : ''}</dl>
      <div class="split"><section class="panel"><div class="panel-head"><h2>Today’s Agenda</h2><span class="meta">Thailand time</span></div>
      <ul class="agenda">${agenda.map(item => `<li class="agenda-item"><span class="agenda-time">${timeRange(item)}</span>
        <span class="agenda-name">${esc(item.title || item.recipient + ' · ' + item.type)}</span>
        ${item.type ? coverageChip(item) || chip(item.progress) : ''}</li>`).join('')}</ul>
        <div class="actions no-print"><a class="button" href="${requestsHash}">Find a Caregiver</a><a class="button" href="#services">Find a Service</a></div></section>
      <section class="panel"><h2>Household</h2><ul class="compact-list">${Care.profilesFor(day(), state.role).map(profile =>
        `<li class="member"><span class="initials">${esc(profile.name.slice(0, 2).toUpperCase())}</span>
        <div><strong>${esc(profile.name)}</strong><p class="meta">${esc(profile.relationship || profile.sharedSummary)}</p></div></li>`).join('')}</ul>
      <a class="button no-print" href="#family">View Family</a></section></div>${restCard()}
      <h2>Care task details</h2>${taskCards()}`;
  }

  function calendar() {
    const events = planner() ? day().events : [];
    const tasks = planner() ? currentTasks() : currentTasks().filter(task => requestById(task.requestId)?.status === 'accepted');
    const requests = currentRequests();
    const hasPending = requests.some(request => request.status === 'pending');
    const controls = calendarRequests(requests);
    const rows = [
      ...events.map(event => ({ ...event, label: event.title, style: 'slot--work' })),
      ...tasks.filter(task => !task.cancelled).map(task => {
        const record = taskById(task.id);
        const gap = planner() ? Care.needsCoverage(day(), record) :
          task.progress !== 'Completed' && !Care.coverage(day(), record).some(request => request.id === task.requestId);
        return { ...task, label: task.recipient + ' · ' + task.type, style: gap ? 'slot--gap' : '' };
      })
    ];
    if (organizer() && day().rest) rows.push({ ...day().rest, label: 'Rest', style: 'slot--rest' });
    const toMin = value => Number(value.slice(11, 13)) * 60 + Number(value.slice(14, 16));
    const first = Math.min(8 * 60, ...rows.map(row => toMin(row.start)));
    const last = Math.max(20 * 60, ...rows.map(row => toMin(row.end)));
    const position = value => (value - first) * 100 / (last - first);
    const timeline = rows.length ? `<div class="schedule"><div class="timeline">
      <div class="timeline-axis"><div class="timeline-ticks">${[8, 11, 14, 17, 20].map(hour =>
        `<span style="left:${position(hour * 60)}%">${String(hour).padStart(2, '0')}:00</span>`).join('')}</div></div>
      ${rows.map(row => `<div class="timeline-row"><span class="timeline-person">${esc(row.label)}</span><div class="timeline-lane">
        <span class="slot ${row.style}" style="--position:${position(toMin(row.start))}%;--length:${Math.max(4, position(toMin(row.end)) - position(toMin(row.start)))}%">
          ${esc(row.label)} <time>${timeRange(row)}</time></span></div></div>`).join('')}</div></div>` : '';
    const schedule = timeline + events.map(event => panel(`<h3>${esc(event.title)}</h3><p>${timeRange(event)}</p>
      ${actions(allowedButton('event', event.id, 'Edit appointment / event'))}`)).join('') +
      taskCards(tasks, 'No accepted assignments for this demo day.') + restCard() +
      actions(allowedButton('newTask', '', 'Create task', 'button--primary'), allowedButton('newEvent', '', 'Create event'));
    return `<div class="no-print"><a href="${requestsHash}">Go to Requests</a></div>
      ${hasPending ? controls : ''}
      <section id="calendar-schedule" class="stack" aria-labelledby="calendar-schedule-heading">
        <h2 id="calendar-schedule-heading">Care schedule</h2>${schedule}</section>
      ${hasPending ? '' : controls}`;
  }

  function family() {
    const people = Care.profilesFor(day(), state.role);
    return (people.length ? people.map(profile => panel(`<h3>${esc(profile.name)}</h3>
      ${profile.relationship ? '<p class="meta">' + esc(profile.relationship) + '</p>' : ''}
      ${organizer() && profile.notes ? '<p><strong>Care instructions</strong> · ' + esc(profile.notes) + '</p>' : ''}
      ${profile.sharedSummary && (organizer() || profile.shared !== false) ? '<p><strong>Shared summary</strong> · ' + esc(profile.sharedSummary) + '</p>' : ''}
      ${organizer() ? '<p class="meta">' + (profile.shared ? 'Shared with the household' : 'Organizer only') + ' · ' + esc(profile.source) + '</p>' : ''}
      ${actions(allowedButton('profile', profile.id, 'Edit profile'))}`)).join('') : panel('No profiles are shared with the household.')) +
      actions(allowedButton('profile', '', 'Add profile', 'button--primary'));
  }

  const auditDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' });

  function requestAudit(request) {
    const entries = [
      [planner() ? 'Sent' : 'Received', request.at, request.sender],
      ['Replied', request.responseAt, request.responder],
      ['Updated', request.changedAt, request.changedBy]
    ];
    return entries.filter(([, at]) => at && Number.isFinite(Date.parse(at))).map(([label, at, actor]) =>
      `${label}${planner() && actor ? ' by ' + esc(Care.roleName(actor)) : ''} <time datetime="${esc(at)}">${auditDate.format(new Date(at))}</time>`
    ).join(' · ');
  }

  function requestCard(request, showActions = true) {
    const task = taskById(request.task);
    const current = task && !task.cancelled && task.version === request.version && task.type === request.type;
    const share = planner() || (current && requestIsOpen(request) && !request.needsReview) ? request.share : null;
    const recipient = share?.recipient || (planner() && current ? task.recipient : '');
    const assignee = request.helper === state.role ? 'For you' : Care.roleName(request.helper);
    const needsFit = request.status === 'pending' && request.helper !== 'provider' && request.review !== 'Confirmed';
    const coverageReview = request.status === 'accepted' && task?.progress !== 'Completed' &&
      !Care.coverage(day(), task).includes(request);
    let note = '';
    if (requestNeedsReview(request)) {
      note = planner()
        ? 'Earlier provider arrangements need review. Cancel the affected arrangement before sending a replacement.'
        : 'The planner needs to review this arrangement.';
    } else if (current && task.hold && requestIsOpen(request)) {
      note = 'The appointment changed. The planner needs to confirm the assistance period.';
    } else if (needsFit) {
      note = planner() ? 'Cancel and retry this request after reviewing the helper’s suitability.'
        : 'Waiting for the planner to review suitability before you can accept.';
    } else if (coverageReview) {
      note = 'Review the current availability and assistance period.';
    }
    const review = requestNeedsReview(request) || coverageReview || (current && task.hold)
      ? chip('Requires review') : chip(request.review || 'Requires review',
        request.review === 'Confirmed' ? 'Suitability confirmed' : 'Suitability requires review');
    const audit = requestAudit(request);
    return panel(`<h3>${recipient ? esc(recipient) + ' · ' : ''}${esc(request.type)}${planner() ? ' · ' + esc(assignee) : ''}</h3>
      <p>${esc(request.start.slice(0, 10))} · ${timeRange(request)} Thailand time${share?.location ? ' · ' + esc(share.location) : ''}</p>
      ${request.service ? '<p class="meta">Simulated inquiry · ' + esc(request.service) + '</p>' : ''}
      ${share?.instructions ? '<p><strong>Shared instructions</strong> · ' + esc(share.instructions) + '</p>' : ''}
      <p class="status-list">${requestChip(request)}${requestIsOpen(request) ? review : ''}</p>
      ${note ? '<p>' + esc(note) + '</p>' : ''}
      ${audit ? '<p class="meta">' + audit + '</p>' : ''}
      ${request.reason ? '<p>' + esc(request.reason) + '</p>' : ''}
      ${showActions ? actions(allowedButton('accept', request.id, 'Accept', 'button--primary'), allowedButton('decline', request.id, 'Decline'),
        allowedButton('cancel', request.id, 'Cancel arrangement'), allowedButton('retry', request.id, 'Retry')) : ''}`);
  }

  function requestTools() {
    const availability = day().helpers[state.role];
    const availabilityPanel = availability ? panel(`<h3>My availability</h3><p>${timeRange(availability)} Thailand time</p>
      ${actions(allowedButton('availability', '', 'Update my availability'))}`) : '';
    if (!planner()) return availabilityPanel;
    const tasks = currentTasks().filter(task => Care.needsCoverage(day(), task) && Care.canAct(state, 'ask', task.id));
    if (!tasks.length) return availabilityPanel;
    return `<article class="panel no-print"><h3>Request help</h3><div class="request-picker">
      <div class="field"><label for="calendar-request-task">Choose a care task</label>
      <select id="calendar-request-task">${option('', 'Select a task')}${tasks.map(task =>
        option(task.id, task.recipient + ' · ' + task.type + ' · ' + timeRange(task))).join('')}</select></div>
      <button type="button" class="button" data-a="ask" id="calendar-request-start" disabled>Review and request help</button>
      </div></article>${availabilityPanel}`;
  }

  function calendarRequests(requests) {
    const pending = requests.filter(request => request.status === 'pending');
    const active = requests.filter(request => {
      const task = taskById(request.task);
      return request.status === 'accepted' && task && !task.cancelled && task.progress !== 'Completed';
    });
    const history = requests.filter(request => request.status !== 'pending' && !active.includes(request));
    let priorActivity = '';
    if (planner() && day().legacy.length) priorActivity = panel('<h3>Earlier Tuesday activity</h3><p class="meta">Historical · requires review</p><p>' +
      esc(JSON.stringify(day().legacy)) + '</p>');
    const closed = history.length || priorActivity ? `<details class="request-history panel">
      <summary>Request history (${history.length})</summary>
      <div class="stack">${history.map(request => requestCard(request)).join('')}${priorActivity}</div></details>` : '';
    return `<section class="stack calendar-requests" aria-labelledby="calendar-requests-heading">
      <header><h2 id="calendar-requests-heading" tabindex="-1">Requests</h2>
      <p class="meta">${Care.scenarios[day().id].weekday} · ${esc(day().date)} · Thailand time</p></header>
      ${pending.length ? '<h3>Awaiting reply</h3>' + pending.map(request => requestCard(request)).join('') :
        '<p>No requests awaiting a reply for this demo day.</p>'}
      ${requestTools()}
      ${active.length ? '<h3>Active arrangements</h3>' + active.map(request => requestCard(request)).join('') : ''}
      ${closed}</section>`;
  }

  function categoryTag(value) {
    const [bg, fg] = categoryColors[value];
    return `<p class="service-category" style="background:${bg};color:${fg}">${value}</p>`;
  }

  function emergencyNumbers() {
    const countryContacts = [
      ['Thailand', [['Medical emergency / ambulance', '1669'], ['Police', '191'], ['Fire and rescue', '199']]],
      ['Japan', [['Fire or ambulance', '119'], ['Police', '110']]]
    ];
    return `<section class="emergency-numbers section-space" aria-labelledby="emergency-numbers-title">
      <h2 id="emergency-numbers-title">Emergency numbers</h2>
      <p>Use the number for the country you are in.</p>
      <div class="service-grid">
        ${countryContacts.map(([place, contacts]) => panel(
          `<h3>${esc(place)}</h3><ul class="emergency-list">${contacts.map(([service, number]) =>
            `<li><a class="emergency-link" href="tel:${esc(number)}" tabindex="0"
              aria-label="${esc(service)}, ${esc(number)}, ${esc(place)}">
              <span>${esc(service)}</span><span class="emergency-number">${esc(number)}</span>
            </a></li>`).join('')}</ul>`
        )).join('')}
      </div>
    </section>`;
  }

  function findCare() {
    const inCategory = item => category === 'All' || item[0] === category;
    const filters = categories.map(value =>
      `<button type="button" class="button filter" data-a="filter" data-id="${value}" aria-pressed="${category === value}">${value}</button>`).join('');
    const countryFilters = countries.map(value =>
      `<button type="button" class="button filter" data-a="country" data-id="${value}" aria-pressed="${country === value}">${value === 'All' ? 'All countries' : value}</button>`).join('');
    const publicCards = services.filter(item => inCategory(item) && (country === 'All' || item[4] === country)).map(([type, name, description, url, place]) =>
      panel(`<h3>${esc(name)}</h3>${categoryTag(type)}<p class="meta">Country: ${esc(place)}</p><p>${esc(description)}</p>
        <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Visit website for ${esc(name)} (opens in a new tab)">Visit website ↗</a>`)).join('');
    const samples = planner() ? `<h2 class="section-space">Sample services · simulated</h2><div class="service-grid">
      ${demoServices.filter(inCategory).map(([type, name]) => panel(`<h3>${name}</h3>${categoryTag(type)}
        <p>Scope: ${type}. Location and accessibility subject to review. Cost unknown.</p>
        ${Care.serviceTasks(day(), type).length ? actions(allowedButton('service', type, 'Choose task for inquiry')) : ''}`)).join('')}</div>` : '';
    const inquiries = planner() ? currentRequests().filter(request => request.service &&
      (category === 'All' || request.service === category)) : [];
    const activity = inquiries.length ? `<section class="stack"><h2 class="section-space">Simulated inquiry status</h2>
      ${inquiries.map(request => requestCard(request, false)).join('')}
      <div class="no-print"><a class="button" href="${requestsHash}">Manage inquiries in Smart Calendar</a></div></section>` : '';
    return `<div class="filters no-print" role="group" aria-label="Country">${countryFilters}</div>
      <div class="filters no-print" role="group" aria-label="Service categories">${filters}</div>
      <h2>Provider websites and resources</h2><div class="service-grid">${publicCards || panel('No listings for this country and category.')}</div>${samples}${activity}
      ${emergencyNumbers()}`;
  }

  function handover() {
    const tasks = currentTasks().filter(task => planner() || requestById(task.requestId)?.status === 'accepted');
    return tasks.map(task => {
      const reports = Care.reportsFor(day(), state.role, task.id);
      const entries = reports.map(report => `<div class="handover-entry"><p><strong>${esc(report.author)}</strong> · ${chip(report.outcome)}</p>
        <p>${esc(report.note)}</p><p class="meta">Recorded ${esc(report.at)} · Care time: ${esc(report.careTime || 'Unknown')} · Remaining: ${esc(report.remaining || 'Review')}</p></div>`).join('');
      const followUps = planner() ? Object.values(state.scenariosById).flatMap(record =>
        record.tasks.filter(item => item.followUpTo?.dayId === day().id && item.followUpTo.taskId === task.id)) : [];
      return panel(`<h3>${esc(task.recipient)} · ${esc(task.type)}</h3><p>${chip(task.progress || 'Not started')}</p>
        ${!planner() && task.instructions ? '<p><strong>Shared instructions</strong> · ' + esc(task.instructions) + '</p>' : ''}
        ${task.progress !== 'Completed' ? '<p>Remaining work needs review.</p>' : ''}${entries}
        ${followUps.map(item => `<p class="meta">Follow-up · ${esc(item.start.slice(0, 10))} · ${timeRange(item)}</p>`).join('')}
        ${actions(allowedButton('report', task.id, 'Record outcome / correction'), allowedButton('follow', task.id, 'Add follow-up'))}`);
    }).join('') || panel('No shared handover records.');
  }

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  let breakDuration = 30;

  const dateParts = scenario => {
    const [year, month, dayOfMonth] = scenario.date.split('-').map(Number);
    return { year, month: monthNames[month - 1], day: dayOfMonth };
  };
  const minutesText = total => total + ' min';

  function breakProposal() {
    return Care.restOptions(day(), breakDuration)[0] || null;
  }

  function breakProposalMarkup() {
    const slot = breakProposal();
    const current = day().rest;
    if (!slot) {
      return `<p class="wb-proposal wb-proposal--none"><strong>No free ${breakDuration}-minute break.</strong>
        Care or work already fills this day. Try a shorter break or choose a custom time.</p>`;
    }
    return `<p class="wb-proposal"><span class="wb-proposal-label">Proposed time</span>
      <strong>${timeRange(slot)}</strong>
      <span class="meta">${breakDuration} minutes · no overlap with your commitments or open care</span>
      ${current ? '<span class="meta">Confirming replaces your current break.</span>' : ''}</p>`;
  }

  function updateBreakProposal() {
    const target = page.querySelector('#break-proposal');
    const confirm = page.querySelector('#confirm-break');
    if (!target || !confirm) return;
    target.innerHTML = breakProposalMarkup();
    confirm.disabled = !breakProposal();
  }

  const segmented = (name, legend, options, selected) => `<fieldset class="wb-seg-field"><legend>${esc(legend)}</legend>
    <div class="wb-seg">${options.map(([value, label], index) => {
      const id = 'wb-' + name + '-' + index;
      return `<input type="radio" class="wb-sr" id="${id}" name="${esc(name)}" value="${esc(value)}"${String(value) === String(selected) ? ' checked' : ''}>
        <label for="${id}">${esc(label)}</label>`;
    }).join('')}</div></fieldset>`;

  function wellbeingDays(rows) {
    return rows.map(row => {
      const info = Care.scenarios[row.id];
      const parts = dateParts(info);
      const selected = row.id === day().id;
      const status = row.open
        ? `<span class="wb-day-status wb-day-status--open"><span class="wb-dot" aria-hidden="true"></span><b>${row.open}</b><span class="wb-word"> open</span></span>`
        : `<span class="wb-day-status"><span class="wb-dot" aria-hidden="true"></span><span aria-hidden="true">✓</span><span class="wb-word"> Clear</span></span>`;
      const spoken = `${info.weekday} ${parts.day} ${parts.month}, ${row.open ? row.open + ' open care task' + (row.open === 1 ? '' : 's') : 'no open care tasks'}`;
      return `<button type="button" class="wb-day" data-a="day" data-id="${esc(row.id)}" aria-pressed="${selected}" aria-label="${esc(spoken)}">
        <span class="wb-day-name">${info.weekday.slice(0, 3)}</span><span class="wb-day-num">${parts.day}</span>${status}</button>`;
    }).join('');
  }

  function wellbeingDayDetail(row) {
    const scenario = Care.scenarios[day().id];
    const parts = dateParts(scenario);
    const open = day().tasks.filter(task => Care.needsCoverage(day(), task));
    return `<div class="wb-detail" aria-live="polite">
      <h3>${scenario.weekday}, ${parts.day} ${parts.month}<span class="meta"> · ${esc(scenario.title)}</span></h3>
      <dl class="wb-stats">
        <div><dt>Confirmed care</dt><dd>${minutesText(row.confirmed)}</dd></div>
        <div><dt>Open tasks</dt><dd>${row.open}</dd></div>
        <div><dt>Planned rest</dt><dd>${minutesText(row.rest)}</dd></div></dl>
      ${open.length ? `<ul class="wb-open-list">${open.map(task =>
        `<li><span>${esc(task.recipient)} · ${esc(task.type)} · ${timeRange(task)}</span>${chip('Needs coverage')}</li>`).join('')}</ul>`
        : '<p class="meta">Every care task today has a confirmed helper.</p>'}</div>`;
  }

  function wellbeingBreak() {
    const rest = day().rest;
    return `<section class="panel wb-card editor-anchor" aria-labelledby="wb-break-title">
      <h2 id="wb-break-title">Plan your break</h2>
      ${rest ? `<p class="wb-current">Planned break: <strong>${timeRange(rest)}</strong> ${chip(restLabel())}</p>` : ''}
      ${segmented('break-duration', 'Break length', Care.durations.map(value => [value, value + ' min']), breakDuration)}
      <div id="break-proposal" aria-live="polite">${breakProposalMarkup()}</div>
      <div class="actions no-print">
        <button type="button" class="button button--primary" id="confirm-break" data-a="confirmBreak"${breakProposal() ? '' : ' disabled'}>${rest ? 'Replace break in calendar' : 'Add break to calendar'}</button>
        ${button('rest', '', 'Choose a custom time')}
        ${rest ? button('removeRest', '', 'Remove break', 'button--quiet') : ''}</div></section>`;
  }

  const checkInChoices = { Sleep: ['Poor', 'OK', 'Good'], Energy: ['Low', 'Medium', 'High'], Stress: ['Low', 'Medium', 'High'] };

  function wellbeingCheckIn() {
    const current = day().ci;
    const groups = Object.entries(checkInChoices).map(([name, options]) => {
      const existing = current[name] || '';
      const values = existing && !options.includes(existing) ? [...options, existing] : options;
      return segmented('ci-' + name, name, [['', 'Skip'], ...values.map(value => [value, value])], existing);
    }).join('');
    const hasCheckIn = Object.values(current).some(Boolean);
    const history = Object.values(state.scenariosById).map(item => {
      const cell = key => item.ci[key] ? esc(item.ci[key]) : '<span aria-label="Not recorded">–</span>';
      return `<tr${item.id === day().id ? ' aria-current="true"' : ''}><th scope="row">${esc(Care.scenarios[item.id].weekday.slice(0, 3))} ${dateParts(Care.scenarios[item.id]).day}</th>
        <td>${cell('Sleep')}</td><td>${cell('Energy')}</td><td>${cell('Stress')}</td></tr>`;
    }).join('');
    return `<section class="panel wb-card editor-anchor no-print" aria-labelledby="wb-ci-title">
      <h2 id="wb-ci-title">How are you feeling?</h2>
      <p class="meta">Private check-in for ${Care.scenarios[day().id].weekday}. Only you can see it. Every question is optional.</p>
      <div class="wb-ci" data-wb-ci>${groups}</div>
      <div class="actions">
        <button type="button" class="button button--primary" data-a="saveCi">Save private check-in</button>
        ${hasCheckIn ? button('clearCi', '', 'Clear check-in', 'button--quiet') : ''}</div>
      <details class="wb-history"><summary>Check-in history this week</summary>
        <div class="wb-table-wrap"><table><caption class="wb-sr">Private check-ins by day</caption>
          <thead><tr><th scope="col">Day</th><th scope="col">Sleep</th><th scope="col">Energy</th><th scope="col">Stress</th></tr></thead>
          <tbody>${history}</tbody></table></div></details></section>`;
  }

  function wellbeing() {
    const rows = Care.weekSummary(state, state.role);
    const today = rows.find(row => row.id === day().id) || { confirmed: 0, open: 0, rest: 0 };
    const total = key => rows.reduce((sum, row) => sum + row[key], 0);
    return `<section aria-label="Week summary"><dl class="wb-metrics">
        <div class="wb-metric"><dt>Confirmed care</dt><dd>${minutesText(total('confirmed'))}</dd><dd class="meta">This week</dd></div>
        <div class="wb-metric"><dt>Open tasks</dt><dd>${total('open')}</dd><dd class="meta">This week</dd></div>
        <div class="wb-metric"><dt>Planned rest</dt><dd>${minutesText(total('rest'))}</dd><dd class="meta">This week</dd></div></dl></section>
      <section class="panel wb-card" aria-labelledby="wb-week-title"><h2 id="wb-week-title">This week</h2>
        <div class="wb-days" role="group" aria-label="Choose a day">${wellbeingDays(rows)}</div>
        ${wellbeingDayDetail(today)}</section>
      <div class="wb-grid">${wellbeingBreak()}${wellbeingCheckIn()}</div>
      <aside class="wb-support no-print" aria-labelledby="wb-support-title">
        <div><h2 id="wb-support-title">You don’t have to do everything alone.</h2>
          <p>Need someone to share your responsibilities?</p></div>
        <a class="button button--primary" href="${requestsHash}">Ask for help</a></aside>`;
  }

  function saveCheckIn() {
    if (!requireSession()) return;
    if (!Care.canAct(state, 'ci')) return say('This action is no longer available in your current role.');
    const fields = {};
    for (const name of Object.keys(checkInChoices)) {
      fields[name] = page.querySelector(`input[name="ci-${name}"]:checked`)?.value || '';
    }
    try {
      save(draft => Care.apply(draft, { action: 'ci', id: '', actor: state.role, dayId: day().id }, fields));
      render();
      page.querySelector('[data-a="saveCi"]')?.focus();
      say('Private check-in saved.');
    } catch (error) {
      say(error.message);
    }
  }

  const viewRenderers = { dash: dashboard, family, calendar, services: findCare, handover, wellbeing };
  function render(focus = false) {
    if (!hasActiveSession()) {
      showPublic('home', focus);
      return;
    }
    editor = null;
    chrome();
    if (recoveryNeeded) {
      page.innerHTML = '<h1 tabindex="-1">Storage recovery required</h1><p>Saved demo data could not be opened. ' +
        (organizer() ? 'Reset the demo storage to start again.' : 'Log out and ask the organizer to reset demo storage.') + '</p>' +
        actions(allowedButton('recover', '', 'Reset storage', 'button--danger'));
    } else {
      const scenario = Care.scenarios[state.activeScenarioId];
      const view = pageFor(state.view);
      const heading = view === 'dash' ? (rolesHome[state.role] || 'Today’s Care Plan') : Care.menus.find(menu => menu.id === view).label;
      const context = scenario.date + ' · ' + (planner() ? scenario.title : scenario.weekday);
      const head = view === 'wellbeing'
        ? `<header class="page-head"><h1 tabindex="-1">${heading}</h1><p>Take care of yourself, too.</p></header>`
        : `<header class="page-head"><p class="eyebrow">${esc(context)}</p><h1 tabindex="-1">${heading}</h1></header>`;
      page.innerHTML = `${head}
        <div class="stack">${viewRenderers[view]()}</div>`;
    }
    if (focus) focusView();
  }

  function option(value, label, selected = '') {
    return `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;
  }

  function field(name, label, control, wide = false, hint = '') {
    return `<div class="field${wide ? ' field--wide' : ''}" data-field="${name}">
      <label for="edit-${name}">${esc(label)}</label>${control}
      ${hint ? '<small>' + esc(hint) + '</small>' : ''}
      <p class="field-error" id="error-${name}" hidden></p></div>`;
  }

  function input(name, label, value, { type = 'text', required = false, attributes = '' } = {}) {
    return field(name, label, `<input id="edit-${name}" name="${name}" type="${type}" value="${esc(value)}"
      aria-describedby="error-${name}"${required ? ' required' : ''} ${attributes}>`);
  }

  function select(name, label, options, value = '', required = false) {
    return field(name, label, `<select id="edit-${name}" name="${name}" aria-describedby="error-${name}"${required ? ' required' : ''}>
      ${options.map(([key, title]) => option(key, title, value)).join('')}</select>`);
  }

  function textarea(name, label, value, hint = '', required = false) {
    return field(name, label, `<textarea id="edit-${name}" name="${name}" rows="3" aria-describedby="error-${name}"${required ? ' required' : ''}>${esc(value)}</textarea>`, true, hint);
  }

  function checkbox(name, label, checked = false) {
    return `<div class="field field--wide" data-field="${name}"><label class="field-check">
      <input type="checkbox" name="${name}" aria-describedby="error-${name}"${checked ? ' checked' : ''}> ${esc(label)}</label>
      <p class="field-error" id="error-${name}" hidden></p></div>`;
  }

  function timeInputs(start, end) {
    return input('start', 'Start time', start, { type: 'time', required: true }) +
      input('end', 'End time', end, { type: 'time', required: true });
  }

  const demoDate = () => input('date', 'Demo date', day().date, { type: 'date', attributes: 'readonly' });

  function taskInputs(task, following) {
    const dateOptions = Object.values(Care.scenarios).map(item => [item.date, item.weekday + ' · ' + item.date]);
    const names = [...new Set([...Care.profilesFor(day(), state.role).map(person => person.name), ...day().tasks.map(item => item.recipient)])];
    return input('recipient', 'Person receiving care', task?.recipient, { required: true, attributes: 'list="known-recipients"' }) +
      `<datalist id="known-recipients">${names.map(name => option(name, name)).join('')}</datalist>` +
      select('type', 'Type of care', Care.taskTypes.map(type => [type, type === 'professional' ? 'Professional support' : type[0].toUpperCase() + type.slice(1)]),
        task?.type || 'supervision', true) +
      (following ? select('date', 'Follow-up date', dateOptions, day().date, true) : demoDate()) +
      timeInputs(task ? Care.time(task.start) : '10:30', task ? Care.time(task.end) : '10:45') +
      input('location', 'Location', task?.location || 'Home') + textarea('instructions', 'Task instructions (optional)', task?.instructions);
  }

  function requestInputs(context) {
    const tasks = context.action === 'service' ? Care.serviceTasks(day(), context.id) : [];
    return (context.action === 'service' ? select('task', 'Care task', [['', 'Choose a care task'], ...tasks.map(task =>
      [task.id, task.recipient + ' · ' + task.type + ' · ' + timeRange(task)])], '', true) : '') +
      '<p class="request-preview field--wide" data-preview></p>' +
      select('helper', 'Helper or sample provider', [['', 'Choose a helper']], '', true) +
      textarea('instructions', 'Instructions to share (optional)', '', 'Only include details this person needs for the task.') +
      checkbox('fit', 'I reviewed the helper’s suitability for this task');
  }

  function setRequestFields(change) {
    const { form, context } = editor;
    const sharedInstructions = form.elements.instructions;
    if (editor.draftKey) editor.instructionsByHelper.set(editor.draftKey, sharedInstructions.value);
    const task = context.action === 'service' ? taskById(form.elements.task.value) : Care.actionTask(day(), context.action, context.id);
    const helper = form.elements.helper;
    if (change !== 'helper') {
      const previous = context.action === 'retry' ? requestById(context.id) : null;
      const service = context.action === 'service' ? context.id : previous?.service;
      const compatible = Care.eligibleHelpers(day(), task, { actor: context.actor, service });
      const preferred = change === 'open' && compatible.some(item => item.actor === previous?.helper) ? previous.helper : '';
      helper.innerHTML = option('', 'Choose a helper', preferred) + compatible.map(person =>
        option(person.actor, person.name + (person.available ? '' : ' · outside stated availability'), preferred)).join('');
      helper.disabled = !task;
    }
    context.version = task?.version;
    editor.draftKey = task && helper.value ? task.id + ':' + helper.value : null;
    const initialInstructions = task && helper.value && helper.value !== 'driver' ? task.instructions || '' : '';
    sharedInstructions.value = editor.instructionsByHelper.get(editor.draftKey) ?? initialInstructions;
    sharedInstructions.disabled = !helper.value;
    const fit = form.elements.fit;
    fit.checked = false;
    fit.disabled = !helper.value || helper.value === 'provider';
    fit.closest('[data-field]').hidden = fit.disabled;
    form.querySelector('[data-preview]').textContent = task ?
      'Sharing: ' + task.recipient + ' · ' + task.type + ' · ' + timeRange(task) + ' Thailand time' +
        (task.location ? ' · ' + task.location : '') : 'Choose a task to review the details and available helper roles.';
  }

  function formDefinition(context) {
    const { action, id } = context;
    const task = Care.actionTask(day(), action, id);
    const request = requestById(id);
    const dayLabel = Care.scenarios[day().id].weekday;
    const dated = { description: dayLabel + ' · ' + day().date + ' · Thailand time' };
    switch (action) {
      case 'ask': case 'retry': case 'service':
        return { ...dated, title: 'Review and request help', fields: requestInputs(context), submit: 'Send request', isRequest: true };
      case 'newTask': case 'edit': case 'follow':
        return {
          ...dated, title: { newTask: 'Create task', edit: 'Edit task', follow: 'Schedule follow-up' }[action],
          fields: taskInputs(task, action === 'follow')
        };
      case 'newEvent': case 'event': {
        const event = day().events.find(item => item.id === id);
        return {
          ...dated, title: event ? 'Edit appointment / event' : 'Create event',
          fields: input('title', 'Event name', event?.title, { required: true }) + demoDate() +
            timeInputs(event ? Care.time(event.start) : '10:00', event ? Care.time(event.end) : '11:00')
        };
      }
      case 'profile': {
        const person = day().profiles.find(item => item.id === id);
        return {
          title: person ? 'Edit profile' : 'Add profile',
          fields: input('name', 'Name', person?.name, { required: true }) + input('relationship', 'Relationship', person?.relationship) +
            textarea('notes', 'Care instructions (organizer only)', person?.notes) +
            textarea('sharedSummary', 'Care summary for the household', person?.sharedSummary, 'Family Member can read this summary when sharing is enabled.') +
            checkbox('shared', 'Share the name, relationship, and care summary with the household', person?.shared)
        };
      }
      case 'availability': {
        const helper = day().helpers[state.role];
        return { ...dated, title: 'Update my availability', fields: timeInputs(Care.time(helper.start), Care.time(helper.end)) };
      }
      case 'accept':
        return {
          title: 'Accept this request?', description: request.share.recipient + ' · ' + request.type + ' · ' + timeRange(request) + ' Thailand time',
          fields: state.role === 'provider' ? checkbox('fit', 'I confirm this simulated service is suitable for the requested task') : '',
          submit: 'Accept request'
        };
      case 'decline':
        return { title: 'Decline this request?', fields: textarea('reason', 'Reason (optional)', ''), submit: 'Decline request' };
      case 'cancel':
        return { title: 'Cancel this arrangement?', fields: textarea('reason', 'Reason (optional)', ''), submit: 'Cancel arrangement', danger: true };
      case 'cancelTask':
        return { title: 'Cancel this care task?', fields: textarea('reason', 'Why is this task no longer required?', '', '', true), submit: 'Cancel task', danger: true };
      case 'review':
        return { title: 'Confirm assistance period?', description: task.recipient + ' · ' + task.type + ' · ' + timeRange(task) + ' Thailand time', submit: 'Confirm period' };
      case 'report':
        return {
          ...dated, title: 'Record outcome / correction',
          fields: select('outcome', 'Outcome', Care.outcomes.map(value => [value, value]), task.progress, true) +
            input('careTime', 'Care time (optional)', '', { type: 'time' }) +
            textarea('note', 'What happened or what are you correcting?', '', '', true) +
            textarea('remaining', 'Remaining work (optional)', '')
        };
      case 'rest':
        return { ...dated, title: 'Reserve a break',
          fields: input('start', 'Start time', day().rest ? Care.time(day().rest.start) : '13:00', { type: 'time', required: true }) +
            select('duration', 'Duration', Care.durations.map(value => [String(value), value + ' minutes']),
              String(day().rest ? Care.minutes(day().rest) : 30), true) };
      case 'removeRest':
        return { title: 'Remove this break?', description: 'This removes the rest block from ' + dayLabel + '’s plan.', submit: 'Remove break' };
      case 'ci': {
        const choices = { Sleep: ['Poor', 'OK', 'Good'], Energy: ['Low', 'Medium', 'High'], Stress: ['Low', 'Medium', 'High'] };
        const fields = Object.entries(choices).map(([name, options]) => {
          const existing = day().ci[name];
          const values = existing && !options.includes(existing) ? [...options, existing] : options;
          return select(name, name + ' (optional)', [['', 'Skip'], ...values.map(value => [value, value])], existing);
        }).join('');
        return { title: 'Edit private check-in', fields };
      }
      case 'clearCi':
        return { title: 'Clear this check-in?', description: 'Only the check-in for ' + dayLabel + ' will be cleared.', submit: 'Clear check-in', danger: true };
      case 'reset':
        return {
          title: 'Reset the ' + dayLabel + ' demo?',
          description: organizer() ? 'This restores the selected day’s sample records, including its rest and check-in.' :
            'This restores the selected day’s care tasks and requests. Profiles and private wellbeing records are kept.',
          submit: 'Reset this demo day', danger: true
        };
      case 'recover':
        return { title: 'Replace unreadable demo data?', description: 'This starts a fresh sample week in this browser.', submit: 'Reset storage', danger: true };
      default:
        return null;
    }
  }

  function closeForm(restoreFocus = true) {
    if (!editor) return;
    const { section, trigger } = editor;
    section.remove();
    trigger.removeAttribute('aria-expanded');
    editor = null;
    if (restoreFocus && trigger.isConnected) trigger.focus();
  }

  function focusEditor(section) {
    const heading = section.querySelector('h2');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  }

  function openForm(trigger) {
    const action = trigger.dataset.a;
    const id = trigger.dataset.id || '';
    if (!Care.canAct(state, action, id)) return say('This action is no longer available in your current role.');
    if (editor?.trigger === trigger) {
      focusEditor(editor.section);
      return;
    }
    const context = {
      action, id, actor: state.role, dayId: day().id,
      version: Care.actionTask(day(), action, id)?.version
    };
    const definition = formDefinition(context);
    if (!definition) return;
    closeForm(false);
    const section = document.createElement('section');
    section.className = 'record-editor no-print';
    section.setAttribute('aria-labelledby', 'editor-title');
    section.innerHTML = `<h2 id="editor-title" tabindex="-1">${esc(definition.title)}</h2>
      ${definition.description ? '<p>' + esc(definition.description) + '</p>' : ''}
      <form novalidate>
        ${definition.fields ? '<div class="form-grid">' + definition.fields + '</div>' : ''}
        <p class="form-error" role="alert" hidden></p>
        <div class="actions"><button type="submit" class="button ${definition.danger ? 'button--danger' : 'button--primary'}">
          ${esc(definition.submit || 'Save')}</button>${button('close-form', '', definition.danger ? 'Keep progress' : 'Cancel')}</div>
      </form>`;
    const anchor = trigger.closest('.panel, .editor-anchor') || page.querySelector('.page-head, h1');
    if (anchor?.matches('.panel, .editor-anchor')) anchor.append(section);
    else if (anchor) anchor.after(section);
    else page.append(section);
    trigger.setAttribute('aria-expanded', 'true');
    editor = { section, trigger, context, form: section.querySelector('form'), isRequest: definition.isRequest,
      instructionsByHelper: new Map(), draftKey: null };
    if (editor.isRequest) setRequestFields('open');
    focusEditor(section);
  }

  function clearFormErrors(form) {
    form.querySelectorAll('.field-error, .form-error').forEach(error => { error.textContent = ''; error.hidden = true; });
    form.querySelectorAll('[aria-invalid]').forEach(control => control.removeAttribute('aria-invalid'));
  }

  function showFormError(form, issue) {
    const control = issue.field ? form.elements.namedItem(issue.field) : null;
    const fieldError = control && !control.disabled ? form.querySelector('#error-' + issue.field) : null;
    const output = fieldError || form.querySelector('.form-error');
    output.hidden = false;
    output.textContent = issue.message || 'Unable to save this change.';
    if (fieldError) {
      control.setAttribute('aria-invalid', 'true');
      control.focus();
    }
  }

  function submitForm(event) {
    if (!editor || event.target !== editor.form) return;
    event.preventDefault();
    if (!requireSession()) return;
    const { form, context } = editor;
    clearFormErrors(form);
    const fields = Object.fromEntries(new FormData(form));
    fields.fit = form.elements.namedItem('fit')?.checked === true;
    fields.shared = form.elements.namedItem('shared')?.checked === true;
    try {
      if (context.action === 'recover') {
        if (!recoveryNeeded || !Care.canAct(state, 'recover') || context.actor !== state.role) throw new Error('Access denied.');
        save(() => Care.fresh());
        recoveryNeeded = false;
      } else {
        save(draft => Care.apply(draft, context, fields));
      }
      syncUrl();
      render(true);
      const messages = {
        ask: 'Request sent.', service: 'Simulated inquiry sent.', retry: 'New request sent.',
        accept: 'Request accepted.', decline: 'Request declined.', cancel: 'Arrangement cancelled.',
        availability: 'Availability updated.', reset: 'Demo day reset.', recover: 'Demo storage reset.'
      };
      say(messages[context.action] || 'Saved.');
    } catch (error) {
      showFormError(form, error);
    }
  }

  function chooseDay(value) {
    if (!requireSession() || !Object.hasOwn(Care.scenarios, value) || recoveryNeeded) return;
    changeContext(draft => { draft.activeScenarioId = value; });
  }

  function clearLoginError() {
    loginError.textContent = '';
    loginError.hidden = true;
    usernameInput.removeAttribute('aria-invalid');
    passwordInput.removeAttribute('aria-invalid');
  }

  function resetLoginForm() {
    loginForm.reset();
    passwordInput.type = 'password';
    passwordToggle.textContent = 'Show';
    passwordToggle.setAttribute('aria-pressed', 'false');
    clearLoginError();
  }

  function clearWorkspace() {
    workspace.hidden = true;
    editor = null;
    page.replaceChildren();
    nav.replaceChildren();
    accountName.textContent = '';
    accountRole.textContent = '';
    document.querySelector('.scenario').textContent = '';
    clearTimeout(feedbackTimer);
    feedback.textContent = '';
    account = null;
    state = null;
    atCalendarRequests = false;
    rawSaved = null;
    recoveryNeeded = false;
    loadMessage = '';
  }

  function showPublic(destination, focus = true, returnToRequests = false) {
    const target = destination === 'login' ? 'login' : 'home';
    const changed = screen !== target;
    clearWorkspace();
    screen = target;
    publicHome.hidden = target !== 'home';
    loginScreen.hidden = target !== 'login';
    if (changed) resetLoginForm();
    skipLink.href = target === 'login' ? '#login-content' : '#home-content';
    const hash = returnToRequests ? requestsHash : '#' + target;
    if (location.hash !== hash) history.replaceState(null, '', hash);
    if (focus && changed) document.querySelector(target === 'login' ? '#login-title' : '#home-title').focus();
  }

  function requireSession() {
    if (hasActiveSession()) return true;
    route(true);
    return false;
  }

  function route(focus = true) {
    const user = sessionUser();
    const requested = location.hash.slice(1);
    const requestsLink = isRequestsRoute(requested);
    if (!user || !Care.roles.some(role => role.id === user.roleId)) {
      showPublic(requested === 'login' || requestsLink ? 'login' : 'home', focus, requestsLink);
      return;
    }
    const entering = !account || account.id !== user.id || !state || screen !== 'workspace';
    let savedRequestsView = false;
    if (entering) {
      clearWorkspace();
      account = user;
      savedRequestsView = loadCare(user);
    }
    screen = 'workspace';
    publicHome.hidden = true;
    loginScreen.hidden = true;
    workspace.hidden = false;
    skipLink.href = '#main-content';
    const openRequests = !recoveryNeeded && (requestsLink || (savedRequestsView && (!requested || requested === 'dash')));
    const view = recoveryNeeded ? 'dash' : pageFor(openRequests ? 'calendar' : requested || 'dash');
    const requestSection = view === 'calendar' && openRequests;
    const changed = state.view !== view || atCalendarRequests !== requestSection;
    state.view = view;
    atCalendarRequests = requestSection;
    syncUrl();
    if (entering || changed) render(focus || requestSection);
    else if (focus && requestsLink && requestSection) focusView();
    if (loadMessage) {
      say(loadMessage);
      loadMessage = '';
    }
  }

  function quickRest(value) {
    const context = { action: 'quickRest', id: value, actor: state.role, dayId: day().id };
    try {
      save(draft => Care.apply(draft, context));
      render(true);
      say('Break reserved.');
    } catch (error) {
      say(error.message);
    }
  }

  document.addEventListener('click', event => {
    const requestsLink = event.target.closest('a[href="' + requestsHash + '"]');
    if (requestsLink && location.hash === requestsHash && !event.metaKey && !event.ctrlKey &&
        !event.shiftKey && !event.altKey && workspace.contains(requestsLink) && hasActiveSession()) {
      event.preventDefault();
      focusView();
      return;
    }
    const trigger = event.target.closest('[data-a]');
    if (!trigger || !workspace.contains(trigger) || !requireSession()) return;
    const { a, id } = trigger.dataset;
    switch (a) {
      case 'close-form':
        closeForm();
        return;
      case 'print':
        if (!recoveryNeeded && Care.canOpen(state.role, state.view)) window.print();
        return;
      case 'country':
        if (state.view === 'services' && countries.includes(id)) {
          country = id;
          render();
          Array.from(page.querySelectorAll('[data-a="country"]')).find(item => item.dataset.id === id)?.focus();
        }
        return;
      case 'filter':
        if (state.view === 'services' && categories.includes(id)) {
          category = id;
          render();
          Array.from(page.querySelectorAll('[data-a="filter"]')).find(item => item.dataset.id === id)?.focus();
        }
        return;
      case 'day':
        if (organizer() && state.view === 'wellbeing') {
          chooseDay(id);
          page.querySelector('.wb-day[aria-pressed="true"]')?.focus();
        }
        return;
      case 'quickRest':
        if (organizer() && state.view === 'wellbeing') quickRest(id);
        return;
      case 'confirmBreak':
        if (organizer() && state.view === 'wellbeing' && breakProposal()) quickRest(String(breakDuration));
        return;
      case 'saveCi':
        if (organizer() && state.view === 'wellbeing') saveCheckIn();
        return;
      default:
        openForm(trigger);
    }
  });
  page.addEventListener('submit', submitForm);
  page.addEventListener('change', event => {
    if (event.target.name !== 'break-duration') return;
    breakDuration = Number(event.target.value);
    updateBreakProposal();
  });
  page.addEventListener('change', event => {
    if (event.target.id === 'calendar-request-task') {
      const start = page.querySelector('#calendar-request-start');
      if (editor?.trigger === start && editor.context.id !== event.target.value) closeForm(false);
      start.dataset.id = event.target.value;
      start.disabled = !Care.canAct(state, 'ask', start.dataset.id);
      return;
    }
    if (editor?.isRequest && editor.form.contains(event.target) && ['task', 'helper'].includes(event.target.name)) {
      clearFormErrors(editor.form);
      setRequestFields(event.target.name);
    }
  });
  page.addEventListener('keydown', event => {
    if (event.key === 'Escape' && editor?.section.contains(event.target)) {
      event.preventDefault();
      closeForm();
    }
  });
  loginForm.addEventListener('submit', event => {
    event.preventDefault();
    clearLoginError();
    try {
      const user = Auth.login(sessionStore(), usernameInput.value, passwordInput.value);
      if (!user) {
        loginError.textContent = 'Incorrect username or password. Please try again.';
        loginError.hidden = false;
        usernameInput.setAttribute('aria-invalid', 'true');
        passwordInput.setAttribute('aria-invalid', 'true');
        passwordInput.value = '';
        passwordInput.focus();
        return;
      }
      resetLoginForm();
      if (!isRequestsRoute(location.hash.slice(1))) history.replaceState(null, '', '#dash');
      route(true);
    } catch (error) {
      loginError.textContent = error.message;
      loginError.hidden = false;
    }
  });
  loginForm.addEventListener('input', clearLoginError);
  passwordToggle.addEventListener('click', () => {
    const showing = passwordInput.type === 'password';
    passwordInput.type = showing ? 'text' : 'password';
    passwordToggle.textContent = showing ? 'Hide' : 'Show';
    passwordToggle.setAttribute('aria-pressed', String(showing));
  });
  const dashboardLink = document.querySelector('#workspace-home-link');
  const navToggle = document.querySelector('#nav-toggle');
  const rail = document.querySelector('.rail');
  function setNavOpen(open) {
    rail.classList.toggle('nav-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
  }
  navToggle.addEventListener('click', () => setNavOpen(!rail.classList.contains('nav-open')));
  nav.addEventListener('click', event => {
    if (event.target.closest('.nav-link')) setNavOpen(false);
  });
  dashboardLink.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!requireSession()) {
      event.preventDefault();
      return;
    }
    setNavOpen(false);
    if (location.hash === dashboardLink.hash) {
      event.preventDefault();
      focusView();
    }
    window.scrollTo(0, 0);
  });

  document.querySelector('#logout').addEventListener('click', () => {
    try {
      Auth.logout(sessionStore());
      resetLoginForm();
      showPublic('home', true);
    } catch (error) {
      say(error.message);
    }
  });
  daySelect.innerHTML = Object.values(Care.scenarios).map(item => option(item.id, item.weekday)).join('');
  daySelect.addEventListener('change', () => chooseDay(daySelect.value));
  window.addEventListener('hashchange', () => route(true));
  window.addEventListener('pageshow', () => route(false));
  skipLink.addEventListener('click', event => {
    event.preventDefault();
    document.querySelector(screen === 'login' ? '#login-content' : screen === 'workspace' ? '#main-content' : '#home-content').focus();
  });
  route(false);
})();
