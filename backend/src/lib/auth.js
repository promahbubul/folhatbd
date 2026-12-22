import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { env } from "./env.js";
import { prisma } from "./prisma.js";

// সাইনআপ বন্ধ। কর্মচারীর অ্যাকাউন্ট শুধু মালিক অ্যাডমিন থেকে খোলেন।
export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "mysql" }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.FRONTEND_URL, // ব্রাউজার Next.js-এর proxy দিয়ে আসে
  // localhost আর 127.0.0.1 একই কম্পিউটার, দুটো দিয়েই লগইন চলে
  trustedOrigins: [env.FRONTEND_URL, env.FRONTEND_URL.replace("//localhost", "//127.0.0.1")],
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 6 },
  plugins: [
    admin({
      roles: { owner: adminAc, manager: userAc, rider: userAc },
      adminRoles: ["owner"],
      defaultRole: "rider",
      bannedUserMessage: "This account is turned off",
    }),
  ],
});
