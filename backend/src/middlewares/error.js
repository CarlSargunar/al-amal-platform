export class CustomError extends Error {
  constructor({message, status ,errors=[]}) {
    super(message);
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

export const errorHandler = (error, req, res, next) => {
  console.debug(error)
  const known = prismaErrors[error.code];
  const status = known?.status || error.status || 500;
  const message = known?.message || error.message || "something went wrong";
  res.status(status).json({ status:false, error: message, message, errors:error.errors || []});
};
