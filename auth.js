(function (global) {
  'use strict';

  const users = typeof module !== 'undefined' && module.exports
    ? require('./users.js') : global.CareUsers;
  const sessionKey = 'cwb2050:auth:v1';
  const byUsername = new Map(users.map(user => [user.username, user]));
  const byId = new Map(users.map(user => [user.id, user]));
  const publicAccount = user => {
    if (!user) return null;
    const { password, ...account } = user;
    return Object.freeze(account);
  };

  function authenticate(username, password) {
    const user = byUsername.get(String(username ?? '').trim().toLowerCase());
    return user && typeof password === 'string' && user.password === password
      ? publicAccount(user) : null;
  }

  function currentUser(storage) {
    try {
      const raw = storage.getItem(sessionKey);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session || typeof session.userId !== 'string') return null;
      return publicAccount(byId.get(session.userId));
    } catch {
      return null;
    }
  }

  function login(storage, username, password) {
    const user = authenticate(username, password);
    if (!user) return null;
    try {
      storage.setItem(sessionKey, JSON.stringify({ userId: user.id }));
    } catch {
      throw new Error('Browser session storage is unavailable. Enable it and try again.');
    }
    return user;
  }

  function logout(storage) {
    try {
      storage.removeItem(sessionKey);
    } catch {
      throw new Error('The login session could not be cleared. Please close this browser tab.');
    }
  }

  const auth = Object.freeze({ sessionKey, authenticate, currentUser, login, logout });
  if (typeof module !== 'undefined' && module.exports) module.exports = auth;
  else global.CareAuth = auth;
})(globalThis);
