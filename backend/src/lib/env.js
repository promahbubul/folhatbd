import "dotenv/config";
import { z } from "zod";

const parsed = z
  .object({
    NODE_ENV: z.string().default("development"),
    PORT: z.coerce.number().default(5000),
    FRONTEND_URL: z.url().default("http://localhost:3000"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is empty. Add your MySQL credentials to .env."),
    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters."),
    TELEGRAM_BOT_TOKEN: z.string().default(""),
    TELEGRAM_CHAT_ID: z.string().default(""),
    CLOUDINARY_CLOUD_NAME: z.string().default(""),
    CLOUDINARY_API_KEY: z.string().default(""),
    CLOUDINARY_API_SECRET: z.string().default(""),
    CLOUDINARY_FOLDER: z.string().regex(/^[\w-]+$/).default("folhatbd"),
    META_PIXEL_ID: z.string().default(""),
    META_ACCESS_TOKEN: z.string().default(""),
    META_TEST_EVENT_CODE: z.string().default(""),
    META_API_VERSION: z.string().default("v25.0"),
  })
  .safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid .env:");
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  process.exit(1);
}

export const env = parsed.data;
