(function (global) {
  'use strict';

  // Fixed, fictional accounts for the GATI 11 demonstration only.
  // These credentials are public to anyone who can inspect the static site.
  const password = 'gati11+';
  const users = Object.freeze([
    { id: 'organizer', username: 'organizer', displayName: 'Chiikawa', role: 'Organizer', roleId: 'MM' },
    { id: 'family_member', username: 'family_member', displayName: 'Family Member', role: 'Family Member', roleId: 'family' },
    { id: 'backup', username: 'backup', displayName: 'Aunt Noi', role: 'Backup', roleId: 'noi' },
    { id: 'driver', username: 'driver', displayName: 'Driver', role: 'Driver', roleId: 'driver' },
    { id: 'sample_provider', username: 'sample_provider', displayName: 'Sample Provider', role: 'Sample Provider', roleId: 'provider' }
  ].map(user => Object.freeze({ ...user, password })));

  if (typeof module !== 'undefined' && module.exports) module.exports = users;
  else global.CareUsers = users;
})(globalThis);
