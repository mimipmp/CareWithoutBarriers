const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Care = require('../care-model.js');
const Auth = require('../auth.js');

const scripts = ['users.js', 'auth.js', 'care-model.js', 'care-app.js'].map(name =>
  [name, fs.readFileSync(path.join(__dirname, '..', name), 'utf8')]);

const storage = () => {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  };
};

// A lightweight DOM/storage harness executes the actual frontend scripts.
// It tests application routing and state without a browser dependency;
// visual layout and native browser interactions still need a browser check.
class Element {
  constructor() {
    this.listeners = new Map();
    this.attributes = new Map();
    this.hidden = false;
    this.value = '';
    this.textContent = '';
    this.innerHTML = '';
    this.type = '';
  }
  addEventListener(name, listener) {
    const listeners = this.listeners.get(name) || [];
    listeners.push(listener);
    this.listeners.set(name, listeners);
  }
  emit(name) {
    for (const listener of this.listeners.get(name) || []) {
      listener({ target: this, preventDefault() {} });
    }
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  removeAttribute(name) { this.attributes.delete(name); }
  replaceChildren() { this.innerHTML = ''; this.textContent = ''; }
  querySelector() { return new Element(); }
  focus() {}
}

function boot({ local = storage(), session = storage(), hash = '' } = {}) {
  const elements = new Map();
  const get = selector => {
    if (!elements.has(selector)) elements.set(selector, new Element());
    return elements.get(selector);
  };
  get('#login-password').type = 'password';
  get('#login-form').reset = () => {
    get('#login-username').value = '';
    get('#login-password').value = '';
  };
  const win = new Element();
  const location = { hash };
  const document = new Element();
  document.querySelector = get;
  const context = vm.createContext({
    window: win, document, location,
    history: { replaceState(_state, _title, value) { location.hash = value; } },
    localStorage: local,
    setTimeout: () => 1,
    clearTimeout: () => {}
  });
  win.sessionStorage = session;
  for (const [name, source] of scripts) vm.runInContext(source, context, { filename: name });
  return {
    local, session, location, get,
    navigate(hashValue) {
      location.hash = hashValue;
      win.emit('hashchange');
    },
    login(username, password) {
      get('#login-username').value = username;
      get('#login-password').value = password;
      get('#login-form').emit('submit');
    },
    logout() { get('#logout').emit('click'); }
  };
}

test('old saved organizer role never bypasses the public homepage or protected routes', () => {
  const local = storage();
  local.setItem(Care.storageKey, JSON.stringify(Care.fresh()));
  const app = boot({ local, hash: '#wellbeing' });
  assert.equal(app.location.hash, '#home');
  assert.equal(app.get('#public-home').hidden, false);
  assert.equal(app.get('#care-workspace').hidden, true);
  assert.equal(app.get('#page').innerHTML, '');
  assert.equal(Auth.currentUser(app.session), null);
});

test('invalid credentials warn; all five correct accounts open their own dashboards', () => {
  const app = boot();
  app.navigate('#login');
  assert.equal(app.get('#login-screen').hidden, false);
  app.login('driver', 'wrong');
  assert.equal(app.get('#login-error').hidden, false);
  assert.match(app.get('#login-error').textContent, /incorrect username or password/i);
  assert.equal(app.get('#care-workspace').hidden, true);
  for (const [username, roleId, name, role, heading] of [
    ['organizer', 'MM', 'Chiikawa', 'Organizer', /Today['’]s Care Plan/],
    ['family_member', 'family', 'Family Member', 'Family Member', /Today['’]s Care Plan/],
    ['backup', 'noi', 'Aunt Noi', 'Backup', /My Care Tasks/],
    ['driver', 'driver', 'Driver', 'Driver', /My Trips/],
    ['sample_provider', 'provider', 'Sample Provider', 'Sample Provider', /My Service Tasks/]
  ]) {
    app.login(username, 'gati11+');
    assert.equal(Auth.currentUser(app.session).roleId, roleId);
    assert.equal(app.get('#account-name').textContent, name);
    assert.equal(app.get('#account-role').textContent, role);
    assert.equal(app.get('#public-home').hidden, true);
    assert.equal(app.get('#login-screen').hidden, true);
    assert.equal(app.get('#care-workspace').hidden, false);
    assert.match(app.get('#page').innerHTML, heading);
    assert.equal(app.get('#login-password').value, '');
    assert.equal(app.get('#care-nav').innerHTML.includes('href="#wellbeing"'), roleId === 'MM');
    app.logout();
    assert.equal(Auth.currentUser(app.session), null);
    assert.equal(app.location.hash, '#home');
    assert.equal(app.get('#page').innerHTML, '');
    assert.equal(app.get('#care-nav').innerHTML, '');
    assert.equal(app.get('#care-workspace').hidden, true);
    app.navigate('#login');
  }
});

test('refresh restores account, protected views fall back, and changing accounts preserves care data', () => {
  const local = storage();
  const old = Care.fresh();
  old.scenariosById.mon.events.push({ id: 'shared-test', title: 'Shared demo appointment' });
  // Use a valid sample event for model restoration.
  Object.assign(old.scenariosById.mon.events.at(-1), old.scenariosById.mon.events[0], {
    id: 'shared-test', title: 'Shared demo appointment'
  });
  local.setItem(Care.storageKey, JSON.stringify(old));
  const app = boot({ local });
  app.navigate('#login');
  app.login('organizer', 'gati11+');
  app.get('#day').value = 'mon';
  app.get('#day').emit('change');
  const saved = local.getItem(Care.storageKey);
  assert.equal(JSON.parse(saved).activeScenarioId, 'mon');
  assert.equal(Object.hasOwn(JSON.parse(saved), 'role'), false);
  assert.equal(Object.hasOwn(JSON.parse(saved), 'view'), false);
  assert.ok(saved.includes('Shared demo appointment'));
  app.logout();
  app.navigate('#wellbeing');
  assert.equal(app.location.hash, '#home');
  app.navigate('#login');
  app.login('driver', 'gati11+');
  const refreshed = boot({ local, session: app.session, hash: '#wellbeing' });
  assert.equal(refreshed.get('#account-name').textContent, 'Driver');
  assert.equal(refreshed.location.hash, '#dash');
  assert.match(refreshed.get('#page').innerHTML, /My Trips/);
  refreshed.navigate('#family');
  assert.equal(refreshed.location.hash, '#dash');
  refreshed.navigate('#services');
  assert.match(refreshed.get('#page').innerHTML, /Find Care/);
  refreshed.logout();
  assert.equal(local.getItem(Care.storageKey), saved);
});

test('corrupt demo storage only offers recovery to a logged-in organizer', () => {
  const local = storage();
  local.setItem(Care.storageKey, 'invalid saved data');
  const app = boot({ local });
  app.navigate('#login');
  app.login('backup', 'gati11+');
  assert.match(app.get('#page').innerHTML, /Storage recovery required/);
  assert.doesNotMatch(app.get('#page').innerHTML, /data-a="recover"/);
  app.logout();
  app.navigate('#login');
  app.login('organizer', 'gati11+');
  assert.match(app.get('#page').innerHTML, /data-a="recover"/);
});
