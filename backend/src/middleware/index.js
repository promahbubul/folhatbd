import { fromNodeHeaders } from "better-auth/node";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import { ZodError } from "zod";
import { auth } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/utils.js";

const ROLES = ["owner", "manager", "rider"];

export async function requireStaff(req, _res, next) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!session) throw new HttpError(401, "Please log in");
  if (!ROLES.includes(session.user.role) || session.user.banned) throw new HttpError(403, "You don't have access to this");
  req.user = session.user;
  next();
}

export const allow = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, "You don't have access to this");
  next();
};

// সফল প্রতিটি বদলের রেকর্ড। route চাইলে res.locals.log-এ পরিষ্কার লেখা দেয়।
const VERBS = { POST: "Added", PUT: "Updated", PATCH: "Updated", DELETE: "Deleted" };
export function recordActivity(req, res, next) {
  const [, , , area, id] = req.originalUrl.split("?")[0].split("/"); // /api/admin/<area>/<id>
  if (VERBS[req.method] && area !== "uploads") {
    res.on("finish", () => {
      if (res.statusCode >= 400) return;
      const name = req.body?.name ?? req.body?.title ?? req.body?.question ?? req.body?.number ?? (id && `#${id}`);
      const action = res.locals.log ?? `${VERBS[req.method]} ${area}${name ? `: ${name}` : ""}`;
      prisma.activity.create({ data: { userName: req.user.name, action } }).catch((err) => console.error("Activity error:", err.message));
    });
  }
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
  P2002: [409, "This link name or code is already in use"],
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
  const status = err.statusCode ?? err.status ?? 500; // Better Auth-এর এরর statusCode দেয়
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 ? "Something went wrong on the server" : err.message });
}
