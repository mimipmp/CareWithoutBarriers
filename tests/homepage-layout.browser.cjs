const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const users = require('../users.js');

let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require(path.join(path.dirname(process.execPath), '../node_modules/playwright'));
}

const url = pathToFileURL(path.join(__dirname, '../index.html')).href;
const { chromium, webkit, devices } = playwright;
const desktop = { viewport: { width: 1440, height: 900 } };
const phone = { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } };
const smallPhone = { ...phone, viewport: { width: 320, height: 740 } };
const iPadPortrait = { ...devices['iPad Pro 11'], viewport: { width: 820, height: 1180 } };
const iPadLandscape = { ...devices['iPad Pro 11 landscape'], viewport: { width: 1180, height: 820 } };
const homeHeadings = {
  MM: 'Today’s Care Plan',
  family: 'Today’s Care Plan',
  noi: 'My Care Tasks',
  driver: 'My Trips',
  provider: 'My Service Tasks'
};

let browser;
before(async () => {
  browser = process.env.CWB_BROWSER_ENGINE === 'webkit'
    ? await webkit.launch({ headless: true })
    : await chromium.launch({
      channel: process.env.CWB_BROWSER_CHANNEL || 'chrome',
      headless: true,
      args: ['--disable-crash-reporter', '--disable-breakpad']
    });
});
after(async () => { await browser?.close(); });

async function inDemo(device, run) {
  const context = await browser.newContext({ ...device, reducedMotion: 'reduce' });
  await context.route(/^https?:\/\//, route => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(url);
    await run(page, locator => device.hasTouch ? locator.tap() : locator.click());
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const link = (scope, name) => scope.getByRole('link', { name, exact: true });
const pageHeading = page => page.locator('#page h1');
const requests = page => page.getByRole('region', { name: 'Requests', exact: true });

async function signIn(page, activate, role) {
  if (!await page.getByLabel('Username', { exact: true }).isVisible()) {
    await activate(link(page, 'Log in'));
  }
  const user = users.find(account => account.roleId === role);
  await page.getByLabel('Username', { exact: true }).fill(user.username);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await activate(button(page, 'Log in'));
  await pageHeading(page).waitFor();
  assert.equal(await pageHeading(page).innerText(), homeHeadings[role]);
}

async function openWorkspaceView(page, activate, label) {
  const toggle = page.locator('#nav-toggle');
  if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') === 'false') await activate(toggle);
  await activate(link(page.locator('#care-nav'), label));
  await page.waitForFunction(name => document.querySelector('#care-nav [aria-current="page"]')?.textContent === name, label);
}

async function openRequests(page, activate, shortcut) {
  await activate(link(page, shortcut));
  await page.waitForFunction(() => document.activeElement?.id === 'calendar-requests-heading');
  assert.equal(new URL(page.url()).hash, '#calendar/requests');
}

async function assertBelowHeader(target, headerSelector) {
  await target.waitFor();
  const position = await target.evaluate((element, selector) => {
    const sticky = document.querySelector(selector).getBoundingClientRect();
    const title = element.getBoundingClientRect();
    return { top: title.top, bottom: title.bottom, headerBottom: sticky.bottom, height: innerHeight };
  }, headerSelector);
  assert.ok(position.top >= position.headerBottom - 1 && position.bottom <= position.height + 1,
    `Element should be visible below the header. ${JSON.stringify(position)}`);
}

async function assertNoPageOverflow(page, view) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 1, `${view} has ${overflow}px of horizontal overflow`);
}

test('homepage content order matches the navbar and the sections have visible labels', async () => {
  await inDemo(desktop, async (page, activate) => {
    const nav = page.locator('#lp-nav');
    assert.deepEqual(await nav.getByRole('link').allTextContents(), ['Home', 'About', 'Features', 'Our Vision']);
    const sections = await page.locator('#home-content > section').evaluateAll(items => items.map(item => item.id || 'home'));
    assert.deepEqual(sections, ['home', 'about', 'features', 'vision']);
    for (const [id, label] of [['about', 'About'], ['features', 'Features'], ['vision', 'Our Vision']]) {
      assert.equal(await page.locator('#' + id).getByText(label, { exact: true }).isVisible(), true);
    }
    await activate(link(page, 'See how it works'));
    await page.waitForFunction(() => document.activeElement?.id === 'about');
    assert.equal(await nav.locator('[aria-current="location"]').textContent(), 'About');
    await assertBelowHeader(page.locator('#how-title'), '.lp-head');
  });
});

for (const [label, device] of [
  ['320px phone', smallPhone], ['390px phone', phone], ['iPad portrait', iPadPortrait], ['iPad landscape', iPadLandscape]
]) {
  test(`${label} opens public sections below the sticky header`, async () => {
    await inDemo(device, async (page, activate) => {
      const menu = page.locator('.lp-menu');
      const nav = page.locator('#lp-nav');
      for (const [name, id, heading] of [
        ['About', 'about', 'how-title'], ['Features', 'features', 'features-title'],
        ['Our Vision', 'vision', 'vision-title'], ['Home', 'home-title', 'home-title']
      ]) {
        if (await menu.isVisible()) await activate(menu);
        await activate(link(nav, name));
        await page.waitForFunction(target => document.activeElement?.id === target, id);
        assert.equal(await menu.getAttribute('aria-expanded'), 'false');
        assert.equal(await nav.locator('[aria-current="location"]').textContent(), name);
        await assertBelowHeader(page.locator('#' + heading), '.lp-head');
      }
      await assertNoPageOverflow(page, 'public homepage');
    });
  });
}

for (const [role, device] of [
  ['MM', desktop], ['family', phone], ['noi', iPadPortrait], ['driver', iPadLandscape], ['provider', smallPhone]
]) {
  test(`${users.find(account => account.roleId === role).role} returns from Requests to their dashboard`, async () => {
    await inDemo(device, async (page, activate) => {
      await signIn(page, activate, role);
      await page.locator('#day').selectOption('thu');
      await openWorkspaceView(page, activate, 'Smart Calendar');
      await openRequests(page, activate, 'Go to Requests');
      const menu = page.locator('#nav-toggle');
      const compact = await menu.isVisible();
      if (compact) await activate(menu);
      const brand = page.locator('.rail-top').getByRole('link', { name: /Care Without Barriers.*Family Dashboard/ });
      await activate(brand);
      await page.waitForURL(url + '#dash');
      await page.waitForFunction(() => document.activeElement === document.querySelector('#page h1'));
      assert.equal(await pageHeading(page).innerText(), homeHeadings[role]);
      assert.equal(await page.locator('#day').inputValue(), 'thu');
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      assert.equal(await page.locator('#care-nav [aria-current="page"]').textContent(), 'Family Dashboard');
      await assertBelowHeader(pageHeading(page), compact ? '.rail' : '.toolbar');

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await brand.press('Enter');
      await page.waitForFunction(() => document.activeElement === document.querySelector('#page h1'));
      await assertBelowHeader(pageHeading(page), compact ? '.rail' : '.toolbar');
    });
  });
}

test('long task details wrap within the schedule and dashboard on a narrow phone', async () => {
  await inDemo(smallPhone, async (page, activate) => {
    await signIn(page, activate, 'MM');
    await openWorkspaceView(page, activate, 'Smart Calendar');
    await activate(button(page, 'Create task'));
    const editor = page.locator('.record-editor');
    const recipient = 'ExampleCareRecipient'.repeat(7);
    await editor.getByLabel('Person receiving care', { exact: true }).fill(recipient);
    await editor.getByLabel('Location', { exact: true }).fill('ExampleAppointmentLocation'.repeat(7));
    await editor.getByLabel('Task instructions (optional)', { exact: true }).fill('ExampleInstruction'.repeat(10));
    await activate(button(editor, 'Save'));
    await editor.waitFor({ state: 'detached' });
    const schedule = page.getByRole('region', { name: 'Care schedule' });
    await schedule.getByRole('heading', { name: recipient + ' · supervision', exact: true }).waitFor();
    await assertNoPageOverflow(page, 'Smart Calendar with a long task');
    await openWorkspaceView(page, activate, 'Family Dashboard');
    await assertNoPageOverflow(page, 'Family Dashboard with a long task');
  });
});

for (const [label, device] of [
  ['desktop', desktop], ['phone', phone], ['iPad portrait', iPadPortrait], ['iPad landscape', iPadLandscape]
]) {
  test(`${label} keeps public and signed-in components within the viewport`, async () => {
    await inDemo(device, async (page, activate) => {
      await assertNoPageOverflow(page, 'public homepage');
      await activate(link(page, 'Log in'));
      await page.getByLabel('Username', { exact: true }).waitFor();
      await assertNoPageOverflow(page, 'login');
      await signIn(page, activate, 'MM');
      await assertNoPageOverflow(page, 'Family Dashboard');

      const editor = page.locator('.record-editor');
      await openWorkspaceView(page, activate, 'Family');
      await activate(button(page, 'Edit profile').first());
      await editor.waitFor();
      await assertNoPageOverflow(page, 'Family profile editor');
      await activate(button(editor, 'Cancel'));

      await openWorkspaceView(page, activate, 'Smart Calendar');
      await page.getByRole('heading', { name: 'Care schedule', exact: true }).waitFor();
      await activate(button(page, 'Create task'));
      await activate(button(editor, 'Save'));
      await editor.getByText('Enter the person who needs care.', { exact: true }).waitFor();
      await assertNoPageOverflow(page, 'Smart Calendar task validation');
      await activate(button(editor, 'Cancel'));
      await openRequests(page, activate, 'Go to Requests');
      await requests(page).getByLabel('Choose a care task', { exact: true }).selectOption('tue-t1');
      await activate(button(requests(page), 'Review and request help'));
      await editor.waitFor();
      const stickyHeader = await page.locator('#nav-toggle').isVisible() ? '.rail' : '.toolbar';
      await assertBelowHeader(editor.getByLabel('Helper or sample provider', { exact: true }), stickyHeader);
      await assertNoPageOverflow(page, 'Smart Calendar request editor');
      await activate(button(editor, 'Cancel'));

      await openWorkspaceView(page, activate, 'Find Care');
      const thailand = button(page.getByRole('group', { name: 'Country' }), 'Thailand');
      await activate(thailand);
      assert.equal(await thailand.getAttribute('aria-pressed'), 'true');
      await assertNoPageOverflow(page, 'Find Care filters and service cards');

      await openWorkspaceView(page, activate, 'Handover');
      await activate(button(page, 'Record outcome / correction').first());
      await editor.waitFor();
      await assertNoPageOverflow(page, 'Handover outcome editor');
      await activate(button(editor, 'Cancel'));

      await openWorkspaceView(page, activate, 'My Wellbeing');
      assert.equal(await page.getByRole('group', { name: 'Choose a day' }).getByRole('button').count(), 7);
      await activate(page.getByText('Check-in history this week', { exact: true }));
      await page.locator('.wb-table-wrap table').waitFor();
      await assertNoPageOverflow(page, 'My Wellbeing metrics and history');
    });
  });
}

for (const [label, device, stacked] of [
  ['desktop', desktop, false], ['320px phone', smallPhone, true], ['390px phone', phone, true],
  ['iPad portrait', iPadPortrait, false], ['iPad landscape', iPadLandscape, false]
]) {
  test(`${label} displays readable emergency numbers with the correct phone links`, async () => {
    await inDemo(device, async (page, activate) => {
      await signIn(page, activate, stacked ? 'noi' : 'MM');
      await openWorkspaceView(page, activate, 'Find Care');
      const contacts = page.getByRole('region', { name: 'Emergency numbers', exact: true });
      await contacts.waitFor();
      assert.equal(await contacts.getByText('Use the number for the country you are in.', { exact: true }).isVisible(), true);
      assert.equal(await contacts.getByText(/^Source:/i).count(), 0);

      const cards = contacts.getByRole('article');
      const positions = await cards.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
      assert.equal(positions.length, 2);
      const [thailand, japan] = positions;
      assert.ok(stacked ? japan.top >= thailand.bottom : japan.left >= thailand.right);

      const entries = [
        ['Thailand', 'Medical emergency / ambulance', '1669'],
        ['Thailand', 'Police', '191'],
        ['Thailand', 'Fire and rescue', '199'],
        ['Japan', 'Fire or ambulance', '119'],
        ['Japan', 'Police', '110']
      ];
      for (const [country, service, number] of entries) {
        const card = cards.filter({ has: page.getByRole('heading', { name: country, exact: true }) });
        const phoneLink = link(card, `${service}, ${number}, ${country}`);
        assert.equal(await phoneLink.getAttribute('href'), 'tel:' + number);
        assert.equal(await phoneLink.getByText(service, { exact: true }).isVisible(), true);
        const target = await phoneLink.getByText(number, { exact: true }).evaluate(digits => ({
          fontSize: parseFloat(getComputedStyle(digits).fontSize),
          weight: Number(getComputedStyle(digits).fontWeight),
          height: digits.closest('a').getBoundingClientRect().height
        }));
        assert.ok(target.fontSize >= 28 && target.weight >= 700 && target.height >= 44,
          `${country} ${service} should have large, bold digits and a 44px tap target`);
      }
      await assertNoPageOverflow(page, 'Find Care emergency numbers');
      await activate(button(page.getByRole('group', { name: 'Country' }), 'Japan'));
      await activate(button(page.getByRole('group', { name: 'Service categories' }), 'Transport'));
      assert.equal(await contacts.getByRole('link').count(), 5);

      const first = link(contacts, 'Medical emergency / ambulance, 1669, Thailand');
      await contacts.evaluate(section => {
        section.addEventListener('click', event => {
          const phoneLink = event.target.closest('a[href^="tel:"]');
          if (!phoneLink) return;
          event.preventDefault();
          section.dataset.activatedPhone = phoneLink.getAttribute('href');
        }, { once: true });
      });
      await activate(first.getByText('Medical emergency / ambulance', { exact: true }));
      assert.equal(await contacts.getAttribute('data-activated-phone'), 'tel:1669');

      await first.focus();
      await page.keyboard.press('Tab');
      const keyboardTarget = await page.evaluate(() => ({
        href: document.activeElement?.getAttribute('href'),
        focusVisible: document.activeElement?.matches(':focus-visible')
      }));
      assert.deepEqual(keyboardTarget, { href: 'tel:191', focusVisible: true });

      if (device === desktop) {
        await page.emulateMedia({ media: 'print' });
        assert.equal(await contacts.isVisible(), true);
        assert.equal(await contacts.getByRole('link').count(), 5);
      }
    });
  });
}

test('the signed-in menu and calendar adapt on either side of their layout breakpoints', async () => {
  await inDemo(desktop, async (page, activate) => {
    await signIn(page, activate, 'MM');
    await openWorkspaceView(page, activate, 'Smart Calendar');
    const toggle = page.locator('#nav-toggle');
    for (const [width, collapsed, chartVisible] of [
      [1071, false, true], [1070, true, true], [1001, true, true], [1000, true, false]
    ]) {
      await page.setViewportSize({ width, height: 820 });
      assert.equal(await toggle.isVisible(), collapsed);
      assert.equal(await page.locator('.schedule').isVisible(), chartVisible);
      assert.equal(await page.getByRole('heading', { name: 'Care schedule', exact: true }).isVisible(), true);
      await assertNoPageOverflow(page, `Smart Calendar at ${width}px`);
    }
    await activate(toggle);
    assert.equal(await link(page.locator('#care-nav'), 'Family Dashboard').isVisible(), true);
  });
});

for (const [label, device, role, helper, task, reply, confirm] of [
  ['phone', phone, 'driver', 'driver', 'tue-t1', 'Accept', 'Accept request'],
  ['iPad portrait', iPadPortrait, 'noi', 'noi', 'tue-t2', 'Decline', 'Decline request']
]) {
  test(`${label} can ${reply.toLowerCase()} a care request by touch`, async () => {
    await inDemo(device, async (page, activate) => {
      await signIn(page, activate, 'MM');
      await openRequests(page, activate, 'Find a Caregiver');
      await requests(page).getByLabel('Choose a care task', { exact: true }).selectOption(task);
      await activate(button(requests(page), 'Review and request help'));
      const editor = page.locator('.record-editor');
      await editor.getByLabel('Helper or sample provider', { exact: true }).selectOption(helper);
      await editor.getByLabel('I reviewed the helper’s suitability for this task', { exact: true }).check();
      await activate(button(editor, 'Send request'));
      await editor.waitFor({ state: 'detached' });
      await activate(button(page, 'Log out'));
      await page.waitForURL(url + '#home');
      await signIn(page, activate, role);
      await openRequests(page, activate, 'View my requests');
      await activate(button(requests(page), reply));
      await assertNoPageOverflow(page, 'request reply editor');
      await activate(button(editor, confirm));
      await editor.waitFor({ state: 'detached' });
      const status = await page.evaluate(() => JSON.parse(localStorage.getItem('cwb2050:v3')).scenariosById.tue.requests[0].status);
      assert.equal(status, reply === 'Accept' ? 'accepted' : 'declined');
    });
  });
}
