import { fromNodeHeaders } from "better-auth/node";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import { ZodError } from "zod";
import { auth } from "../lib/auth.js";
import { HttpError } from "../lib/utils.js";

export async function requireAdmin(req, _res, next) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!session) throw new HttpError(401, "Please log in");
  next();
}

export const limit = (max, minutes = 10) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many attempts. Please try again in a few minutes." },
  });

export function notFound() {
  throw new HttpError(404, "Not found");
}

const PRISMA_ERRORS = {
  P2002: [409, "This link name is already in use"],
  P2003: [409, "Other records depend on this"],
  P2025: [404, "Not found"],
};

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: err.issues[0]?.message ?? "Invalid data",
      issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }
  if (err instanceof multer.MulterError) return res.status(400).json({ message: "Photos can't be larger than 8 MB" });
  if (PRISMA_ERRORS[err.code]) {
    const [status, message] = PRISMA_ERRORS[err.code];
    return res.status(status).json({ message });
  }
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 ? "Something went wrong on the server" : err.message });
}
