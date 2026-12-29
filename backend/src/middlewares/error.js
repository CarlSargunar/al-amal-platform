import { logError } from '../utils/log.js';

// The message of a CustomError is written for the user and is sent to them.
export class CustomError extends Error {
  constructor({message, status ,errors=[]}) {
    super(message);
    this.name = 'CustomError';
    this.status = status;
    this.errors=errors;
  }
}

// Prisma: unique constraint violated / second record in a one-to-one relation /
// record to update or delete not found.
const prismaErrors = {
  P2014: { status: 409, message: "Already exists" },
  P2002: { status: 409, message: "Already exists" },
  P2025: { status: 404, message: "Not found" },
};

const describeError = (error) => {
  if (error instanceof CustomError) return error;
  if (prismaErrors[error.code]) return prismaErrors[error.code];
  // Raised by Express for a body that isn't valid JSON or is too large.
  if (error.expose && error.status < 500) return { status: error.status, message: "Bad request" };
  return { status: 500, message: "حدث خطأ غير متوقع. حاول مرة أخرى." };
};

export const errorHandler = (error, req, res, next) => {
  const { status, message, errors = [] } = describeError(error);
  if (status >= 500) logError(`${req.method} ${req.originalUrl.split('?')[0]}`, error);
  res.status(status).json({ status: false, error: message, message, errors });
};
