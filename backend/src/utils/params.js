import { CustomError } from '../middlewares/error.js';

const MAX_INT = 2147483647;

export const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > MAX_INT) {
    throw new CustomError({ message: 'Not found', status: 404 });
  }
  return id;
};

export const parseLimit = (value, fallback) => {
  const limit = Number(value);
  return Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : fallback;
};
