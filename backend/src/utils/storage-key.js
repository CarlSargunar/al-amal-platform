import { randomUUID } from 'crypto';

// Upload keys contain the owner's user id. Keys come back from the browser
// before they are saved, and saved keys are later signed for reading or deleted,
// so a key that isn't the caller's own must never be stored.
export const buildStorageKey = (scope, userId, filename) => {
  const base = String(filename)
    .split(/[\\/]/)
    .pop()
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .slice(-150);
  const safe = ['', '.', '..'].includes(base) ? 'file' : base;
  return `${scope}/${userId}/${randomUUID()}/${safe}`;
};

export const isOwnStorageKey = (key, scope, userId) =>
  typeof key === 'string' &&
  key.startsWith(`${scope}/${userId}/`) &&
  !key.split('/').includes('..');
