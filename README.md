# ফলহাট (folhatbd.com)

- `frontend/`: Next.js, Tailwind CSS, shadcn/ui (ক্রেতার সাইট ও `/admin`)
- `backend/`: Express.js, Prisma, MySQL

## প্রথমবার চালানো

1. `backend/.env`-এ `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` বসান।
2. ডাটাবেজ তৈরি:
   ```
   cd backend
   pnpm install
   pnpm db:generate
   pnpm db:deploy
   pnpm db:seed
   ```
   `db:seed` বারবার চালানো নিরাপদ। এটি:
   - `.env`-এ `ADMIN_EMAIL` ও `ADMIN_PASSWORD` থাকলে অ্যাডমিন বানায়
   - যে পেজ, প্রশ্নোত্তর, ব্যানার বা ফল নেই শুধু সেগুলো যোগ করে, আপনার বদলানো লেখা মোছে না
   - নতুন ফল বন্ধ অবস্থায় যোগ করে। দাম ও স্টক দিয়ে অ্যাডমিন থেকে চালু করতে হয়
3. দুটি আলাদা টার্মিনালে চালান:
   ```
   cd backend  && pnpm dev     # http://localhost:5000
   cd frontend && pnpm dev     # http://localhost:3000
   ```

## অন্যান্য

- `pnpm db:temp` (backend): MySQL ছাড়াই পরীক্ষার জন্য অস্থায়ী ডাটাবেজ। বন্ধ করলে ডেটা মুছে যায়।
- অ্যাডমিন পাসওয়ার্ড বদলাতে `.env`-এ নতুন পাসওয়ার্ড দিয়ে আবার `pnpm db:seed` চালান।
- ফলের ছবি `backend/uploads/`-এ থাকে। ডাটাবেজের সাথে এটিও ব্যাকআপ রাখুন।

- ফলের ছবির উৎস ও লাইসেন্স: `backend/prisma/photos/SOURCES.md`

## Telegram-এ নতুন অর্ডারের মেসেজ

1. Telegram-এ `@BotFather` খুলে `/newbot` পাঠান, নাম দিন। যে token দেবে সেটি `backend/.env`-এ `TELEGRAM_BOT_TOKEN`-এ বসান।
2. নতুন bot-টি খুলে একটি মেসেজ পাঠান (গ্রুপে চাইলে bot-কে গ্রুপে যোগ করে সেখানে লিখুন)।
3. ব্রাউজারে `https://api.telegram.org/bot<TOKEN>/getUpdates` খুলুন। `"chat":{"id":...}`-এর সংখ্যাটি `TELEGRAM_CHAT_ID`-তে বসান (গ্রুপের হলে শুরুতে `-` থাকে)।
4. backend আবার চালু করুন।

## লাইভে

- `backend/.env`: `NODE_ENV=production`, `FRONTEND_URL=https://folhatbd.com`
- `frontend/.env.local`: `NEXT_PUBLIC_SITE_URL=https://folhatbd.com`, তারপর `pnpm build` ও `pnpm start`
- Meta: `META_PIXEL_ID` ও `META_ACCESS_TOKEN` (backend), `NEXT_PUBLIC_META_PIXEL_ID` (frontend, বদলালে আবার build)
