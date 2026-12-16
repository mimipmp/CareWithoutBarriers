const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const users = require('../users.js');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require(path.join(path.dirname(process.execPath), '../node_modules/playwright')));
}

const url = pathToFileURL(path.join(__dirname, '../index.html')).href;
const homeHeadings = {
  MM: 'Today’s Care Plan', family: 'Today’s Care Plan',
  noi: 'My Care Tasks', driver: 'My Trips', provider: 'My Service Tasks'
};
let browser;

before(async () => {
  browser = await chromium.launch({
    channel: process.env.CWB_BROWSER_CHANNEL || 'chrome',
    headless: true,
    args: ['--disable-crash-reporter', '--disable-breakpad']
  });
});
after(async () => { await browser?.close(); });

async function inDemo(run, viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(3500);
  page.on('pageerror', error => errors.push(error.message));
  try {
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const heading = (page, name) => page.getByRole('heading', { name, exact: true, level: 1 });
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const link = (scope, name) => scope.getByRole('link', { name, exact: true });
const editor = page => page.locator('.record-editor');
const requests = page => page.getByRole('region', { name: 'Requests', exact: true });
const card = (scope, title) => scope.getByRole('article').filter({
  has: (scope.page?.() || scope).getByRole('heading', { name: title, exact: true })
});
const records = page => page.evaluate(() => JSON.parse(localStorage.getItem('cwb2050:v3')));

async function signIn(page, role, destination = homeHeadings[role]) {
  const logout = button(page, 'Log out');
  if (await logout.isVisible()) await logout.click();
  if (!await page.getByLabel('Username', { exact: true }).isVisible()) await link(page, 'Log in').click();
  const user = users.find(entry => entry.roleId === role);
  await page.getByLabel('Username', { exact: true }).fill(user.username);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await button(page, 'Log in').click();
  await heading(page, destination).waitFor();
}

async function navigate(page, label) {
  const menu = page.locator('#nav-toggle');
  if (await menu.isVisible() && await menu.getAttribute('aria-expanded') === 'false') await menu.click();
  await link(page.locator('#care-nav'), label).click();
  await heading(page, label).waitFor();
}

async function expectRequests(page) {
  await requests(page).waitFor();
  assert.equal(new URL(page.url()).hash, '#calendar/requests');
  assert.equal(await page.locator('#care-nav [aria-current=page]').innerText(), 'Smart Calendar');
}

async function sendFromCalendar(page, taskId, helper, instructions) {
  await page.getByLabel('Choose a care task', { exact: true }).selectOption(taskId);
  await button(requests(page), 'Review and request help').click();
  const form = editor(page);
  await form.getByLabel('Helper or sample provider', { exact: true }).selectOption(helper);
  await form.getByLabel('Instructions to share (optional)', { exact: true }).fill(instructions);
  await form.getByLabel('I reviewed the helper’s suitability for this task', { exact: true }).check();
  await button(form, 'Send request').click();
  await form.waitFor({ state: 'detached' });
}

test('Chiikawa requests a trip and Driver accepts it from Calendar without covering accompaniment', async () => {
  await inDemo(async page => {
    await page.goto(url);
    await signIn(page, 'MM');
    await link(page, 'Find a Caregiver').click();
    await expectRequests(page);
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Requests');
    await sendFromCalendar(page, 'tue-t1', 'driver', 'Meet at the clinic entrance.');
    const planTrip = card(requests(page), 'Grandma · transport · Driver');
    assert.match(await planTrip.innerText(), /Awaiting reply/);
    assert.equal(await button(planTrip, 'Accept').count(), 0);

    await signIn(page, 'driver');
    await link(page, 'View my requests').click();
    await expectRequests(page);
    const trip = card(requests(page), 'Grandma · transport');
    assert.match(await trip.innerText(), /2050-11-22.*09:30–11:30.*Thailand time/);
    assert.match(await trip.innerText(), /Clinic/);
    assert.match(await trip.innerText(), /Meet at the clinic entrance/);
    assert.equal(await requests(page).getByText(/Grandpa|accompaniment/).count(), 0);
    assert.equal(await button(page, 'Create task').count(), 0);
    assert.equal(await button(requests(page), 'Update my availability').count(), 1);
    await button(requests(page), 'Update my availability').click();
    await editor(page).getByLabel('Start time', { exact: true }).fill('10:00');
    await button(editor(page), 'Save').click();
    await editor(page).waitFor({ state: 'detached' });
    await button(trip, 'Accept').click();
    await button(editor(page), 'Accept request').click();
    assert.match(await editor(page).innerText(), /prevents full coverage/);
    assert.equal((await records(page)).scenariosById.tue.requests[0].status, 'pending');
    await button(editor(page), 'Cancel').click();
    await button(requests(page), 'Update my availability').click();
    await editor(page).getByLabel('Start time', { exact: true }).fill('09:00');
    await button(editor(page), 'Save').click();
    await editor(page).waitFor({ state: 'detached' });
    await button(trip, 'Accept').click();
    await button(editor(page), 'Accept request').click();
    await editor(page).waitFor({ state: 'detached' });
    assert.match(await requests(page).innerText(), /Accepted/);
    const saved = (await records(page)).scenariosById.tue;
    assert.deepEqual(saved.requests.map(item => [item.task, item.helper, item.status]), [['tue-t1', 'driver', 'accepted']]);
    assert.equal(saved.tasks.find(item => item.id === 'tue-t1').progress, 'Not started');

    await page.reload();
    await expectRequests(page);
    assert.match(await requests(page).innerText(), /Accepted/);
    await signIn(page, 'MM');
    await navigate(page, 'Smart Calendar');
    const tasks = page.locator('#calendar-schedule');
    assert.match(await card(tasks, 'Grandma · transport').innerText(), /Coverage confirmed: Driver/);
    assert.match(await card(tasks, 'Grandma · accompaniment').innerText(), /Needs coverage/);
  });
});

test('Family Member plans help and Aunt Noi can update availability and decline her own request', async () => {
  await inDemo(async page => {
    await page.goto(url);
    await signIn(page, 'family');
    await link(page, 'Find a Caregiver').click();
    await expectRequests(page);
    await sendFromCalendar(page, 'tue-t2', 'noi', 'Meet Grandma before the appointment.');
    await signIn(page, 'noi');
    await link(page, 'View my requests').click();
    await expectRequests(page);
    await button(requests(page), 'Update my availability').click();
    await editor(page).getByLabel('Start time', { exact: true }).fill('09:00');
    await editor(page).getByLabel('End time', { exact: true }).fill('12:00');
    await button(editor(page), 'Save').click();
    await editor(page).waitFor({ state: 'detached' });
    assert.match(await requests(page).innerText(), /09:00–12:00/);
    assert.equal(await button(page, 'Create event').count(), 0);

    await button(card(requests(page), 'Grandma · accompaniment'), 'Decline').click();
    await editor(page).getByLabel('Reason (optional)', { exact: true }).fill('I have another commitment.');
    await button(editor(page), 'Decline request').click();
    await editor(page).waitFor({ state: 'detached' });
    assert.equal(await button(requests(page), 'Accept').count(), 0);

    await signIn(page, 'family');
    await link(page, 'Find a Caregiver').click();
    await expectRequests(page);
    const history = requests(page).locator('details');
    assert.equal(await history.evaluate(element => element.open), false);
    await history.getByText('Request history', { exact: false }).first().click();
    const past = card(history, 'Grandma · accompaniment · Aunt Noi');
    assert.match(await past.innerText(), /Declined/);
    assert.match(await past.innerText(), /I have another commitment/);
    await button(past, 'Retry').click();
    await editor(page).getByLabel('I reviewed the helper’s suitability for this task', { exact: true }).check();
    await button(editor(page), 'Send request').click();
    await editor(page).waitFor({ state: 'detached' });
    const saved = (await records(page)).scenariosById.tue.requests;
    assert.deepEqual(saved.map(item => [item.status, item.sender]), [['declined', 'family'], ['pending', 'family']]);
    assert.equal(saved[1].retry, saved[0].id);
    const live = card(requests(page), 'Grandma · accompaniment · Aunt Noi').filter({
      has: button(page, 'Cancel arrangement')
    });
    await button(live, 'Cancel arrangement').click();
    await button(editor(page), 'Cancel arrangement').click();
    await editor(page).waitFor({ state: 'detached' });
    assert.equal((await records(page)).scenariosById.tue.requests[1].status, 'cancelled');
  });
});

test('Family Member helper can accept and decline their own Smart Calendar requests', async () => {
  await inDemo(async page => {
    await page.goto(url);
    await signIn(page, 'MM');
    await link(page, 'Find a Caregiver').click();
    await expectRequests(page);
    await sendFromCalendar(page, 'tue-t1', { label: 'Family Member' }, 'Meet at the clinic entrance.');
    await sendFromCalendar(page, 'tue-t3', 'family', 'Meet Grandpa at home.');
    const rideForPlanner = card(requests(page), 'Grandma · transport · Family Member');
    assert.match(await rideForPlanner.innerText(), /Awaiting reply/);
    assert.equal(await button(rideForPlanner, 'Accept').count(), 0);
    const schedule = page.locator('#calendar-schedule');
    assert.match(await card(schedule, 'Grandma · transport').innerText(), /Needs coverage/);

    await signIn(page, 'family');
    await link(page, 'Find a Caregiver').click();
    await expectRequests(page);
    const availability = card(requests(page), 'My availability');
    assert.match(await availability.innerText(), /09:00–17:00 Thailand time/);
    await button(availability, 'Update my availability').click();
    await editor(page).getByLabel('End time', { exact: true }).fill('16:30');
    await button(editor(page), 'Save').click();
    await editor(page).waitFor({ state: 'detached' });

    await page.getByLabel('Choose a care task', { exact: true }).selectOption('tue-t1');
    await button(requests(page), 'Review and request help').click();
    const selfChoices = editor(page).getByLabel('Helper or sample provider', { exact: true });
    assert.deepEqual(await selfChoices.getByRole('option').allTextContents(), ['Choose a helper', 'Aunt Noi', 'Driver']);
    await button(editor(page), 'Cancel').click();

    const myRide = card(requests(page), 'Grandma · transport · For you');
    assert.match(await myRide.innerText(), /Meet at the clinic entrance/);
    await button(myRide, 'Accept').click();
    await button(editor(page), 'Accept request').click();
    await editor(page).waitFor({ state: 'detached' });
    assert.match(await myRide.innerText(), /Accepted/);
    assert.match(await card(schedule, 'Grandma · transport').innerText(), /Coverage confirmed: Family Member/);
    assert.match(await card(schedule, 'Grandma · accompaniment').innerText(), /Needs coverage/);

    const supervision = card(requests(page), 'Grandpa · supervision · For you');
    await button(supervision, 'Accept').click();
    await button(editor(page), 'Accept request').click();
    assert.match(await editor(page).getByRole('alert').innerText(), /overlapping assignment/);
    assert.match(await supervision.innerText(), /Awaiting reply/);
    await button(editor(page), 'Cancel').click();
    await button(supervision, 'Decline').click();
    await editor(page).getByLabel('Reason (optional)', { exact: true }).fill('I’m covering the clinic ride.');
    await button(editor(page), 'Decline request').click();
    await editor(page).waitFor({ state: 'detached' });

    await page.reload();
    await expectRequests(page);
    assert.match(await availability.innerText(), /09:00–16:30 Thailand time/);
    assert.match(await myRide.innerText(), /Accepted/);
    assert.match(await card(schedule, 'Grandpa · supervision').innerText(), /Needs coverage/);
    const history = requests(page).locator('.request-history');
    await history.locator('summary').click();
    assert.match(await card(history, 'Grandpa · supervision · For you').innerText(), /Declined.*covering the clinic ride/s);
    const saved = (await records(page)).scenariosById;
    assert.deepEqual(saved.tue.requests.map(request => [request.status, request.responder]),
      [['accepted', 'family'], ['declined', 'family']]);
    assert.equal(saved.tue.tasks[0].progress, 'Not started');
    assert.equal(saved.wed.helpers.family.end, '2050-11-23T17:00:00+07:00');

    await signIn(page, 'MM');
    await link(page, 'Find a Caregiver').click();
    await expectRequests(page);
    await requests(page).locator('summary').click();
    await button(card(requests(page).locator('.request-history'), 'Grandpa · supervision · Family Member'), 'Retry').click();
    const retryForm = editor(page);
    assert.equal(await retryForm.getByLabel('Helper or sample provider', { exact: true }).inputValue(), 'family');
    await retryForm.getByLabel('I reviewed the helper’s suitability for this task', { exact: true }).check();
    await button(retryForm, 'Send request').click();
    await retryForm.waitFor({ state: 'detached' });
    const retry = (await records(page)).scenariosById.tue.requests.at(-1);
    assert.equal(retry.helper, 'family');
    assert.equal(retry.retry, saved.tue.requests[1].id);
    assert.equal(retry.status, 'pending');
  });
});

test('Find Care opens pending sample inquiries in Calendar and Sample Provider confirms suitability there', async () => {
  await inDemo(async page => {
    await page.goto(url);
    await signIn(page, 'MM');
    await navigate(page, 'Find Care');
    await button(card(page, 'Sample home support'), 'Choose task for inquiry').click();
    await editor(page).getByLabel('Care task', { exact: true }).selectOption('tue-t3');
    assert.equal(await editor(page).getByRole('option', { name: /^Family Member/ }).count(), 0);
    await editor(page).getByLabel('Helper or sample provider', { exact: true }).selectOption('provider');
    await button(editor(page), 'Send request').click();
    await editor(page).waitFor({ state: 'detached' });
    await link(page, 'Manage inquiries in Smart Calendar').click();
    await expectRequests(page);
    assert.match(await card(requests(page), 'Grandpa · supervision · Sample Provider').innerText(), /Awaiting reply/);

    await signIn(page, 'provider');
    await link(page, 'View my requests').click();
    await expectRequests(page);
    const inquiry = card(requests(page), 'Grandpa · supervision');
    assert.match(await inquiry.innerText(), /Simulated inquiry/);
    assert.equal(await requests(page).getByText(/Grandma/).count(), 0);
    await button(inquiry, 'Accept').click();
    await button(editor(page), 'Accept request').click();
    assert.match(await editor(page).innerText(), /Confirm suitability/);
    assert.equal((await records(page)).scenariosById.tue.requests[0].status, 'pending');
    await editor(page).getByLabel('I confirm this simulated service is suitable for the requested task', { exact: true }).check();
    await button(editor(page), 'Accept request').click();
    await editor(page).waitFor({ state: 'detached' });
    assert.equal((await records(page)).scenariosById.tue.requests[0].status, 'accepted');
    assert.equal((await records(page)).scenariosById.tue.tasks[2].progress, 'Not started');
  });
});

test('legacy and wellbeing links reach Requests, preserve the day, and require sign-in', async () => {
  await inDemo(async page => {
    await page.goto(url + '#circle');
    await heading(page, 'Welcome back').waitFor();
    assert.equal(await page.locator('#care-workspace').isVisible(), false);
    await signIn(page, 'MM', 'Smart Calendar');
    await expectRequests(page);
    await page.locator('#day').selectOption('thu');
    await expectRequests(page);
    await navigate(page, 'My Wellbeing');
    await link(page, 'Ask for help').click();
    await expectRequests(page);
    assert.equal(await page.locator('#day').inputValue(), 'thu');
    await page.locator('#day').focus();
    await page.goto(url + '#circle');
    await page.waitForFunction(() => document.activeElement?.id === 'calendar-requests-heading');
    await expectRequests(page);
    assert.equal(await page.locator('#day').inputValue(), 'thu');
    assert.equal(await page.locator('#care-nav').getByText('Care Circle', { exact: true }).count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  }, { width: 360, height: 780 });
});

test('a saved Care Circle view opens Requests for the signed-in role and restores the selected day', async () => {
  await inDemo(async page => {
    await page.goto(url);
    await page.evaluate(() => {
      const saved = CareModel.fresh();
      saved.view = 'circle';
      saved.activeScenarioId = 'thu';
      localStorage.setItem('cwb2050:v3', JSON.stringify(saved));
    });
    await signIn(page, 'noi', 'Smart Calendar');
    await expectRequests(page);
    assert.equal(await page.locator('#day').inputValue(), 'thu');
    assert.match(await card(requests(page), 'Grandma · accompaniment').innerText(), /Accepted/);
    assert.equal(await button(page, 'Create task').count(), 0);
  });
});

test('an original saved Care Circle view opens Requests after migration', async () => {
  await inDemo(async page => {
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.setItem('cwb2050', JSON.stringify({ view: 'circle', req: [{ label: 'Earlier request' }] }));
    });
    await signIn(page, 'MM', 'Smart Calendar');
    await expectRequests(page);
    assert.equal(await page.locator('#day').inputValue(), 'tue');
    assert.deepEqual((await records(page)).scenariosById.tue.legacy[0], { label: 'Earlier request' });
  });
});

test('changing the task selection closes the previous request form and uses the new task', async () => {
  await inDemo(async page => {
    await page.goto(url);
    await signIn(page, 'MM');
    await link(page, 'Find a Caregiver').click();
    await expectRequests(page);
    const taskPicker = page.getByLabel('Choose a care task', { exact: true });
    const start = button(requests(page), 'Review and request help');
    await taskPicker.selectOption('tue-t1');
    await start.click();
    assert.match(await editor(page).locator('[data-preview]').textContent(), /transport/);
    await taskPicker.selectOption('tue-t2');
    assert.equal(await editor(page).count(), 0);
    await sendFromCalendar(page, 'tue-t2', 'noi', 'Meet before the appointment.');
    assert.deepEqual((await records(page)).scenariosById.tue.requests.map(request => request.task), ['tue-t2']);
  });
});

test('a reply opened before a planner cancels the request cannot restore coverage', async () => {
  await inDemo(async page => {
    await page.goto(url);
    await signIn(page, 'MM');
    await link(page, 'Find a Caregiver').click();
    await expectRequests(page);
    await sendFromCalendar(page, 'tue-t1', 'driver', 'Wait by the entrance.');
    await signIn(page, 'driver');
    await link(page, 'View my requests').click();
    await expectRequests(page);
    await button(card(requests(page), 'Grandma · transport'), 'Accept').click();

    const otherTab = await page.context().newPage();
    try {
      await otherTab.goto(url);
      await signIn(otherTab, 'MM');
      await link(otherTab, 'Find a Caregiver').click();
      await expectRequests(otherTab);
      await button(card(requests(otherTab), 'Grandma · transport · Driver'), 'Cancel arrangement').click();
      await button(editor(otherTab), 'Cancel arrangement').click();
      await editor(otherTab).waitFor({ state: 'detached' });

      await button(editor(page), 'Accept request').click();
      assert.match(await editor(page).innerText(), /refresh/i);
      assert.equal((await records(page)).scenariosById.tue.requests[0].status, 'cancelled');
      await page.reload();
      await expectRequests(page);
      assert.equal(await button(requests(page), 'Accept').count(), 0);
    } finally {
      await otherTab.close();
    }
  });
});

test('Driver’s calendar warns about their own availability even if another helper covers the ride', async () => {
  await inDemo(async page => {
    await page.goto(url);
    await page.evaluate(() => {
      const saved = CareModel.fresh();
      for (const helper of ['driver', 'noi']) {
        saved.role = 'MM';
        CareModel.apply(saved, { action: 'ask', id: 'tue-t1', actor: 'MM', dayId: 'tue' }, { helper, fit: true });
        saved.role = helper;
        CareModel.apply(saved, {
          action: 'accept', id: saved.scenariosById.tue.requests.at(-1).id, actor: helper, dayId: 'tue'
        });
      }
      saved.role = 'driver';
      CareModel.apply(saved, { action: 'availability', actor: 'driver', dayId: 'tue' }, { start: '10:00', end: '12:00' });
      localStorage.setItem('cwb2050:v3', JSON.stringify(saved));
    });
    await signIn(page, 'driver');
    await navigate(page, 'Smart Calendar');
    const bar = page.locator('.schedule .slot').filter({ hasText: 'Grandma · transport' });
    assert.match(await bar.getAttribute('class'), /slot--gap/);
    assert.match(await card(requests(page), 'Grandma · transport').innerText(), /Requires review/);
    assert.doesNotMatch(await page.locator('#page').innerText(), /Aunt Noi/);
  });
});
