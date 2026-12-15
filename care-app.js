(function () {
  'use strict';

  const Care = globalThis.CareModel;
  const page = document.querySelector('#page');
  const nav = document.querySelector('#care-nav');
  const roleSelect = document.querySelector('#role');
  const daySelect = document.querySelector('#day');
  const feedback = document.querySelector('#feedback');
  const resetButton = document.querySelector('[data-a="reset"]');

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
    ['Needs coverage', 'danger'], ['No break planned', 'neutral'], ['Declined', 'danger'], ['Not suitable', 'danger'], ['Not completed', 'danger']
  ]);
  const rolesHome = { noi: 'My Care Tasks', driver: 'My Trips', provider: 'My Service Tasks' };

  let state;
  let rawSaved = null;
  let recoveryNeeded = false;
  let loadMessage = '';
  let category = 'All';
  let country = 'All';
  const countries = ['All', 'Thailand', 'Japan'];
  let editor;
  let feedbackTimer;

  try {
    rawSaved = localStorage.getItem(Care.storageKey);
    const previous = rawSaved === null ? localStorage.getItem('cwb2050:v2') : null;
    const legacy = rawSaved === null && previous === null ? localStorage.getItem('cwb2050') : null;
    state = Care.restore(JSON.parse(rawSaved ?? previous), JSON.parse(legacy));
    if (rawSaved === null && (previous !== null || legacy !== null)) {
      try {
        const migrated = JSON.stringify(state);
        localStorage.setItem(Care.storageKey, migrated);
        rawSaved = migrated;
      } catch {
        loadMessage = 'The earlier demo was loaded. Changes can be kept once browser storage is available.';
      }
    }
  } catch {
    recoveryNeeded = true;
    state = { ...Care.fresh(), role: null };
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
  const button = (action, id, label, className = '', accessibleName = '') =>
    `<button type="button" class="button ${className}" data-a="${action}" data-id="${esc(id)}"${accessibleName ? ' aria-label="' + esc(label + ' ' + accessibleName) + '"' : ''}>${esc(label)}</button>`;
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
    let current;
    try {
      current = localStorage.getItem(Care.storageKey);
    } catch {
      throw new Error('Browser storage is unavailable. Your changes were not saved.');
    }
    if (rawSaved !== current) throw new Error('The demo changed in another tab. Review that tab before saving here.');
    const draft = JSON.parse(JSON.stringify(state));
    const next = change(draft) || draft;
    const serialized = JSON.stringify(next);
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
      roleSelect.value = state.role || '';
      daySelect.value = state.activeScenarioId;
      syncUrl();
      say(error.message);
    }
  }

  function pageFor(view) {
    if (view === 'circle') view = 'calendar';
    return Care.canOpen(state.role, view) ? view : 'dash';
  }

  function syncUrl() {
    if (location.hash === '#' + state.view) return;
    if (!location.hash && state.view === 'dash') return;
    history.replaceState(null, '', '#' + state.view);
  }

  function chrome() {
    roleSelect.innerHTML = (state.role ? '' : '<option disabled value="">Choose a demo role</option>') +
      Care.roles.map(role => option(role.id, role.label, state.role)).join('');
    roleSelect.value = state.role || '';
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
    if (planner()) {
      const requests = currentRequests().filter(request => request.task === task.id);
      status = coverageChip(task) + (task.progress ? ' ' + chip(task.progress) : '');
      if (requests.some(request => request.status === 'pending' && !request.needsReview)) status += ' ' + chip('Awaiting reply');
      if (task.hold || requests.some(requestNeedsReview)) {
        status += ' ' + chip('Requires review');
        note = task.hold ? 'The appointment changed. Review the assistance period.' : 'Review arrangements from the earlier provider records.';
      } else if (Care.coverage(day(), task).length > 1) {
        note = 'More than one helper has confirmed. Review the arrangements under Care requests.';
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
      ${planner() && !task.cancelled && !Care.canAct(state, 'edit', task.id)
        ? '<p class="meta">Care has been recorded. Use <a href="#handover">Handover</a> to correct it or schedule a follow-up.</p>' : ''}
      ${actions(allowedButton('edit', task.id, 'Edit task'), allowedButton('ask', task.id, 'Review and request help'),
        allowedButton('cancelTask', task.id, 'Cancel task'), allowedButton('review', task.id, 'Confirm assistance period'))}`);
  }

  function taskCards() {
    return currentTasks().map(taskCard).join('') || panel('No shared care tasks for this demo day.');
  }

  function dashboard() {
    if (!planner()) {
      const pending = currentRequests().filter(request => request.status === 'pending' && !request.needsReview).length;
      return `<section class="panel"><h2>Requests awaiting your reply</h2><p>${pending}</p>
        <a class="button" href="#calendar">Open Smart Calendar</a></section>${taskCards()}`;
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
        <div class="actions no-print"><a class="button" href="#calendar">Request Help</a><a class="button" href="#services">Find a Service</a></div></section>
      <section class="panel"><h2>Household</h2><ul class="compact-list">${Care.profilesFor(day(), state.role).map(profile =>
        `<li class="member"><span class="initials">${esc(profile.name.slice(0, 2).toUpperCase())}</span>
        <div><strong>${esc(profile.name)}</strong><p class="meta">${esc(profile.relationship || profile.sharedSummary)}</p></div></li>`).join('')}</ul>
      <a class="button no-print" href="#family">View Family</a></section></div>${restCard()}
      <h2>Care task details</h2>${taskCards()}`;
  }

  let selectedSlot = null;

  function slotMarkup(row, position, length) {
    const key = row.kind + ':' + row.id;
    const selected = selectedSlot?.dayId === day().id && selectedSlot.role === state.role && selectedSlot.key === key;
    return `<button type="button" class="slot slot--action ${row.style}" style="--position:${position}%;--length:${length}%"
      data-a="slot" data-id="${esc(key)}" aria-pressed="${selected}"
      aria-label="${esc(row.label + ', ' + timeRange(row) + '. Show details and actions')}">${esc(row.label)} <time>${timeRange(row)}</time></button>`;
  }

  function slotDetail() {
    if (!selectedSlot || selectedSlot.dayId !== day().id || selectedSlot.role !== state.role) return '';
    const [kind, id] = selectedSlot.key.split(':');
    let body = '';
    if (kind === 'task') {
      const task = currentTasks().find(item => item.id === id && !item.cancelled);
      body = task ? taskCard(task) : '';
    } else if (kind === 'event' && planner()) {
      const event = day().events.find(item => item.id === id);
      body = event ? panel(`<h3>${esc(event.title)}</h3><p>${timeRange(event)}</p>
        ${actions(allowedButton('event', event.id, 'Edit appointment / event'))}`) : '';
    } else if (kind === 'rest' && organizer() && day().rest) {
      body = panel(`<h3>Rest block</h3><p>${timeRange(day().rest)} · ${chip(restLabel())}</p>
        ${actions(allowedButton('rest', '', 'Edit break'), allowedButton('removeRest', '', 'Remove break'))}`);
    }
    return `<section class="slot-detail editor-anchor" aria-label="Selected time slot" tabindex="-1">${body ||
      '<p class="meta">This slot is no longer available.</p>'}</section>`;
  }

  function calendar() {
    const events = planner() ? day().events : [];
    const rows = [
      ...events.map(event => ({ ...event, kind: 'event', label: event.title, style: 'slot--work' })),
      ...currentTasks().filter(task => !task.cancelled).map(task => ({
        ...task, kind: 'task', label: task.recipient + ' · ' + task.type,
        style: planner() && Care.needsCoverage(day(), task) ? 'slot--gap' : ''
      }))
    ];
    if (organizer() && day().rest) rows.push({ ...day().rest, id: 'rest', kind: 'rest', label: 'Rest', style: 'slot--rest' });
    const toMin = value => Number(value.slice(11, 13)) * 60 + Number(value.slice(14, 16));
    const first = Math.min(8 * 60, ...rows.map(row => toMin(row.start)));
    const last = Math.max(20 * 60, ...rows.map(row => toMin(row.end)));
    const position = value => (value - first) * 100 / (last - first);
    const timeline = rows.length ? `<section class="schedule"><h2>Schedule overview</h2>
      <p class="meta no-print">Select any time slot to see its details and actions.</p><div class="timeline">
      <div class="timeline-axis"><div class="timeline-ticks">${[8, 11, 14, 17, 20].map(hour =>
        `<span style="left:${position(hour * 60)}%">${String(hour).padStart(2, '0')}:00</span>`).join('')}</div></div>
      ${rows.map(row => `<div class="timeline-row"><span class="timeline-person">${esc(row.label)}</span><div class="timeline-lane">
        ${slotMarkup(row, position(toMin(row.start)), Math.max(4, position(toMin(row.end)) - position(toMin(row.start))))}</div></div>`).join('')}</div></section>`
      : panel('No scheduled items for this demo day.');
    return timeline + slotDetail() + requestsSection() +
      actions(allowedButton('newTask', '', 'Create task', 'button--primary'), allowedButton('newEvent', '', 'Create event'));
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

  function requestCard(request, showActions = true) {
    const task = taskById(request.task);
    const recipient = planner()
      ? request.share?.recipient || (task && task.version === request.version ? task.recipient : '')
      : currentTasks().find(item => item.requestId === request.id)?.recipient;
    const needsFit = request.status === 'pending' && request.helper !== 'provider' && request.review !== 'Confirmed';
    const note = requestNeedsReview(request)
      ? 'Earlier provider arrangements need review. Cancel the affected arrangement before sending a replacement.'
      : needsFit ? (planner()
        ? 'Cancel and retry this request after reviewing the helper’s suitability.'
        : 'Waiting for the planner to review suitability before you can accept.') : '';
    const review = requestNeedsReview(request) ? 'Requires review' : request.review || 'Requires review';
    return panel(`<h3>${recipient ? esc(recipient) + ' · ' : ''}${esc(request.type)}${planner() ? ' · ' + esc(Care.roleName(request.helper)) : ''}</h3>
      <p>${timeRange(request)} · ${requestChip(request)} ${requestIsOpen(request) ? chip(review) : ''}</p>
      ${note ? '<p>' + esc(note) + '</p>' : ''}
      ${planner() && request.sender ? '<p class="meta">Sent by ' + esc(Care.roleName(request.sender)) + ' · ' + esc(request.at) +
        (request.responder ? ' · Reply by ' + esc(Care.roleName(request.responder)) : '') + '</p>' : ''}
      ${request.reason ? '<p>' + esc(request.reason) + '</p>' : ''}
      ${showActions ? actions(allowedButton('accept', request.id, 'Accept', 'button--primary'), allowedButton('decline', request.id, 'Decline'),
        allowedButton('cancel', request.id, 'Cancel arrangement'), allowedButton('retry', request.id, 'Retry')) : ''}`);
  }

  function requestsSection() {
    const requests = currentRequests().map(request => requestCard(request)).join('');
    let history = '';
    if (planner() && day().legacy.length) history = panel('<h3>Earlier Tuesday activity</h3><p class="meta">Historical · requires review</p><p>' +
      esc(JSON.stringify(day().legacy)) + '</p>');
    return `<section class="stack"><h2>${planner() ? 'Care requests' : 'My requests'}</h2>` +
      (requests || panel('No requests for this demo day.')) + actions(allowedButton('availability', '', 'Update my availability')) + history + '</section>';
  }

  function categoryTag(value) {
    const [bg, fg] = categoryColors[value];
    return `<p class="service-category" style="background:${bg};color:${fg}">${value}</p>`;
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
      <div class="no-print"><a class="button" href="#calendar">Manage inquiries in Smart Calendar</a></div></section>` : '';
    return `<div class="filters no-print" role="group" aria-label="Country">${countryFilters}</div>
      <div class="filters no-print" role="group" aria-label="Service categories">${filters}</div>
      <h2>Provider websites and resources</h2><div class="service-grid">${publicCards || panel('No listings for this country and category.')}</div>${samples}${activity}
      <h2 class="section-space">Emergency numbers</h2><p>Use the number for the country you are in.</p>
      ${panel('<h3>Thailand</h3><p>Medical emergency / ambulance <a href="tel:1669">1669</a> · Police <a href="tel:191">191</a> · Fire and rescue <a href="tel:199">199</a></p><h3>Japan</h3><p>Fire or ambulance <a href="tel:119">119</a> · Police <a href="tel:110">110</a></p><p class="meta">Source: supplied requirements, checked 11 December 2026 (Thailand government/BMA; JNTO/FDMA).</p>')}`;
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
        ${task.progress !== 'Completed' ? '<p>Remaining work needs review.</p>' : '<p class="meta">Handover completed. It can only be completed once, so no further outcome can be recorded.</p>'}${entries}
        ${followUps.map(item => `<p class="meta">Follow-up · ${esc(item.start.slice(0, 10))} · ${timeRange(item)}</p>`).join('')}
        ${actions(allowedButton('report', task.id, 'Record outcome / correction'), allowedButton('follow', task.id, 'Add follow-up'))}`);
    }).join('') || panel('No shared handover records.');
  }

  const minutesText = total => {
    const hours = Math.floor(total / 60);
    const rest = total % 60;
    return hours && rest ? hours + ' h ' + rest + ' min' : hours ? hours + ' h' : rest + ' min';
  };

  function wellbeing() {
    const rows = Care.weekSummary(state, state.role);
    const today = rows.find(row => row.id === day().id) || { confirmed: 0, open: 0, rest: 0 };
    const scenario = Care.scenarios[day().id];
    const rest = day().rest;
    const needsHelp = rest && restLabel() !== 'Reserved';

    const metrics = `<dl class="metrics">
      <div class="metric"><dt>Care with a confirmed helper</dt><dd>${minutesText(today.confirmed)}</dd></div>
      <div class="metric"><dt>Care still needing a helper</dt><dd>${today.open}</dd></div>
      <div class="metric"><dt>Rest reserved</dt><dd>${minutesText(today.rest)}</dd></div></dl>`;

    const quick = Care.durations.map(duration => {
      const slot = Care.restOptions(day(), duration)[0];
      return slot ? button('quickRest', String(duration), duration + ' min · ' + timeRange(slot)) : '';
    });
    const breakText = !rest ? 'You have no break planned for this day. Choose a quick option or set your own time.'
      : needsHelp ? 'This break overlaps care that still needs a helper, so it is not protected yet. Ask for help, or move the break to a free time.'
      : 'Your break is reserved and does not overlap any care or commitment.';
    const breakCard = `<section class="panel editor-anchor"><div class="panel-head"><h3>Plan a break</h3>${rest ? chip(restLabel()) : chip('No break planned')}</div>
      ${rest ? '<p><strong>' + timeRange(rest) + '</strong> · Thailand time</p>' : ''}<p>${breakText}</p>
      ${quick.some(Boolean) ? '<p class="meta no-print">Earliest free times on this day</p>' : ''}
      ${actions(...quick, button('rest', '', rest ? 'Change break time' : 'Choose my own time'),
        rest ? button('removeRest', '', 'Remove break') : '')}
      ${needsHelp ? '<div class="actions no-print"><a class="button button--primary" href="#calendar">Ask for help in Smart Calendar</a></div>' : ''}</section>`;

    const emptyDay = !today.confirmed && !today.open
      ? '<p class="meta">No hands-on care is scheduled on this day. It is a good day to plan a break or review the week.</p>' : '';

    const weekRows = rows.map(row => {
      const info = Care.scenarios[row.id];
      const here = row.id === day().id;
      return `<tr${here ? ' aria-current="true" class="week-current"' : ''}>
        <th scope="row"><strong>${info.weekday}</strong><span class="meta">${esc(info.date.slice(5))}</span></th>
        <td>${minutesText(row.confirmed)}</td>
        <td>${row.open ? chip('Needs coverage', row.open + ' open') : '<span class="meta">None</span>'}</td>
        <td>${minutesText(row.rest)}</td>
        <td class="no-print">${here ? '<span class="meta">Viewing</span>' : button('day', row.id, 'View', '', info.weekday)}</td></tr>`;
    }).join('');
    const week = `<section><h2>This week</h2><div class="table-wrap"><table class="week-table">
      <caption class="meta">Care times come from confirmed helpers only. “Open” means a care task still needs a helper.</caption>
      <thead><tr><th scope="col">Day</th><th scope="col">Care covered</th><th scope="col">Open care</th><th scope="col">Rest</th><th scope="col" class="no-print"><span class="visually-hidden">Open day</span></th></tr></thead>
      <tbody>${weekRows}</tbody></table></div></section>`;

    const current = Object.entries(day().ci).filter(([, value]) => value);
    const history = Object.values(state.scenariosById).map(item => {
      const entries = Object.entries(item.ci).filter(([, value]) => value);
      return `<li><strong>${esc(Care.scenarios[item.id].weekday)}</strong> · ${entries.length
        ? esc(entries.map(([key, value]) => key + ' ' + value).join(' · ')) : '<span class="meta">Not recorded</span>'}</li>`;
    }).join('');
    const checkIn = `<section class="panel editor-anchor no-print"><div class="panel-head"><h3>My check-in for ${scenario.weekday}</h3>
      <span class="meta">Private · only you can see this</span></div>
      ${current.length ? '<p>' + esc(current.map(([key, value]) => key + ': ' + value).join(' · ')) + '</p>'
        : '<p>You have not recorded a check-in for this day. Sleep, energy and stress are all optional.</p>'}
      ${actions(button('ci', '', current.length ? 'Edit check-in' : 'Add check-in'), current.length ? button('clearCi', '', 'Clear check-in') : '')}
      <details class="check-history"><summary>See the whole week</summary><ul class="compact-list">${history}</ul></details></section>`;

    return `<p class="meta">A private space for planning rest. Only Chiikawa can see this page.</p>
      <section><h2>${scenario.weekday}, ${esc(scenario.date)}</h2><p class="meta">${esc(scenario.title)}</p>${metrics}${emptyDay}</section>
      ${breakCard}${checkIn}${week}`;
  }

  const viewRenderers = { dash: dashboard, family, calendar, services: findCare, handover, wellbeing };
  function render(focus = false) {
    editor = null;
    chrome();
    if (recoveryNeeded) {
      page.innerHTML = '<h1 tabindex="-1">Storage recovery required</h1><p>Saved demo data could not be opened. Choose Chiikawa to start a fresh demo.</p>' +
        actions(allowedButton('recover', '', 'Reset storage', 'button--danger'));
    } else if (!state.role) {
      page.innerHTML = '<h1 tabindex="-1">Choose a demo role</h1><p>Select a role in View as to open its care workspace.</p>';
    } else {
      const scenario = Care.scenarios[state.activeScenarioId];
      const view = pageFor(state.view);
      const heading = view === 'dash' ? (rolesHome[state.role] || 'Today’s Care Plan') : Care.menus.find(menu => menu.id === view).label;
      const context = scenario.date + ' · ' + (planner() ? scenario.title : scenario.weekday);
      page.innerHTML = `<header class="page-head"><p class="eyebrow">${esc(context)}</p><h1 tabindex="-1">${heading}</h1></header>
        <div class="stack">${viewRenderers[view]()}</div>`;
    }
    if (focus) page.querySelector('h1')?.focus();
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
      const compatible = Care.eligibleHelpers(day(), task);
      const previous = context.action === 'retry' ? requestById(context.id) : null;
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

  function openForm(trigger) {
    const action = trigger.dataset.a;
    const id = trigger.dataset.id || '';
    if (!Care.canAct(state, action, id)) return say('This action is no longer available in your current role.');
    if (editor?.trigger === trigger) {
      editor.section.querySelector('h2').focus();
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
    section.querySelector('h2').focus();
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
      const messages = { ask: 'Request sent.', service: 'Simulated inquiry sent.', retry: 'New request sent.', reset: 'Demo day reset.', recover: 'Demo storage reset.' };
      say(messages[context.action] || 'Saved.');
    } catch (error) {
      showFormError(form, error);
    }
  }

  function chooseDay(value) {
    if (!Object.hasOwn(Care.scenarios, value) || recoveryNeeded || !state.role) return;
    changeContext(draft => { draft.activeScenarioId = value; });
  }

  function pickRole(value) {
    if (!Care.roles.some(role => role.id === value)) return;
    if (recoveryNeeded) {
      state.role = value;
      render(true);
      return;
    }
    changeContext(draft => {
      draft.role = value;
      if (!Care.canOpen(value, draft.view)) draft.view = 'dash';
    });
  }

  function route() {
    if (recoveryNeeded || !state.role) return;
    const view = pageFor(location.hash.slice(1) || 'dash');
    if (state.view === view) {
      syncUrl();
      return;
    }
    changeContext(draft => { draft.view = view; });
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
    const trigger = event.target.closest('[data-a]');
    if (!trigger) return;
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
      case 'slot':
        if (state.view === 'calendar' && !recoveryNeeded) {
          closeForm(false);
          selectedSlot = selectedSlot?.key === id && selectedSlot.dayId === day().id && selectedSlot.role === state.role ? null : { key: id, dayId: day().id, role: state.role };
          render();
          (selectedSlot ? page.querySelector('.slot-detail') : null)?.focus();
          if (!selectedSlot) Array.from(page.querySelectorAll('[data-a="slot"]')).find(item => item.dataset.id === id)?.focus();
        }
        return;
      case 'day':
        if (organizer() && state.view === 'wellbeing') chooseDay(id);
        return;
      case 'quickRest':
        if (organizer() && state.view === 'wellbeing') quickRest(id);
        return;
      default:
        openForm(trigger);
    }
  });
  page.addEventListener('submit', submitForm);
  page.addEventListener('change', event => {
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
  roleSelect.addEventListener('change', () => pickRole(roleSelect.value));
  daySelect.innerHTML = Object.values(Care.scenarios).map(item => option(item.id, item.weekday)).join('');
  daySelect.addEventListener('change', () => chooseDay(daySelect.value));
  window.addEventListener('hashchange', route);
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    document.querySelector('#main-content').focus();
  });
  state.view = pageFor(location.hash ? location.hash.slice(1) : state.view);
  syncUrl();
  render();
  if (loadMessage) say(loadMessage);
})();
