const assert = require('node:assert/strict');
const { test } = require('node:test');
const Auth = require('../auth.js');
const Users = require('../users.js');
const Care = require('../care-model.js');

function memoryStorage() {
  const entries = new Map();
  return {
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) { entries.set(key, String(value)); },
    removeItem(key) { entries.delete(key); }
  };
}

test('five accounts map one-to-one to the existing model roles', () => {
  assert.deepEqual(Users.map(user => user.username), ['organizer', 'family_member', 'backup', 'driver', 'sample_provider']);
  assert.deepEqual(Users.map(user => user.roleId), Care.roles.map(role => role.id));
  assert.equal(new Set(Users.map(user => user.id)).size, 5);
  for (const user of Users) {
    const result = Auth.authenticate(user.username, 'gati11+');
    assert.equal(result.roleId, user.roleId);
    assert.equal(result.displayName, user.displayName);
    assert.equal(Object.hasOwn(result, 'password'), false);
  }
});

test('username is normalized but the password must match exactly', () => {
  assert.equal(Auth.authenticate('  FAMILY_MEMBER ', 'gati11+').roleId, 'family');
  for (const [username, password] of [
    ['organizer', 'wrong'], ['organizer', 'GATI11+'], ['organizer', 'gati11+ '],
    ['unknown', 'gati11+'], ['', 'gati11+'], ['driver', ''],
    ['__proto__', 'gati11+'], [null, null]
  ]) assert.equal(Auth.authenticate(username, password), null);
});

test('a session contains an account ID only and survives re-reading the session', () => {
  const storage = memoryStorage();
  assert.equal(Auth.currentUser(storage), null);
  assert.equal(Auth.login(storage, 'backup', 'gati11+').roleId, 'noi');
  assert.deepEqual(JSON.parse(storage.getItem(Auth.sessionKey)), { userId: 'backup' });
  assert.equal(Auth.currentUser(storage).roleId, 'noi');
  assert.equal(Auth.currentUser(storage).displayName, 'Aunt Noi');
});

test('unknown or corrupted sessions cannot represent an authenticated user', () => {
  const storage = memoryStorage();
  for (const raw of ['{', 'null', '[]', '{"userId":"unknown"}', '{"roleId":"MM"}']) {
    storage.setItem(Auth.sessionKey, raw);
    assert.equal(Auth.currentUser(storage), null);
  }
  storage.setItem(Auth.sessionKey, JSON.stringify({ userId: 'driver', roleId: 'MM' }));
  assert.equal(Auth.currentUser(storage).roleId, 'driver');
});

test('failed login creates no session; logout leaves the care data unchanged', () => {
  const storage = memoryStorage();
  storage.setItem(Care.storageKey, '{"fictional":"shared care records"}');
  assert.equal(Auth.login(storage, 'driver', 'wrong'), null);
  assert.equal(Auth.currentUser(storage), null);
  Auth.login(storage, 'organizer', 'gati11+');
  Auth.logout(storage);
  assert.equal(Auth.currentUser(storage), null);
  assert.equal(storage.getItem(Care.storageKey), '{"fictional":"shared care records"}');
  Auth.login(storage, 'driver', 'gati11+');
  assert.equal(Auth.currentUser(storage).roleId, 'driver');
  assert.equal(Care.canOpen(Auth.currentUser(storage).roleId, 'wellbeing'), false);
});

test('blocked session storage fails safely rather than granting access', () => {
  assert.equal(Auth.currentUser(null), null);
  assert.throws(() => Auth.login(null, 'organizer', 'gati11+'), /session storage/i);
  assert.throws(() => Auth.logout(null), /could not be cleared/i);
});
