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
   `db:seed` অ্যাডমিন বানায়, আর ক্যাটালগ খালি থাকলে নমুনা ফল যোগ করে।
3. দুটি আলাদা টার্মিনালে চালান:
   ```
   cd backend  && pnpm dev     # http://localhost:5000
   cd frontend && pnpm dev     # http://localhost:3000
   ```

## অন্যান্য

- `pnpm db:temp` (backend): MySQL ছাড়াই পরীক্ষার জন্য অস্থায়ী ডাটাবেজ। বন্ধ করলে ডেটা মুছে যায়।
- অ্যাডমিন পাসওয়ার্ড বদলাতে `.env`-এ নতুন পাসওয়ার্ড দিয়ে আবার `pnpm db:seed` চালান।
- ফলের ছবি `backend/uploads/`-এ থাকে। ডাটাবেজের সাথে এটিও ব্যাকআপ রাখুন।

## লাইভে

- `backend/.env`: `NODE_ENV=production`, `FRONTEND_URL=https://folhatbd.com`
- `frontend/.env.local`: `NEXT_PUBLIC_SITE_URL=https://folhatbd.com`, তারপর `pnpm build` ও `pnpm start`
- Meta: `META_PIXEL_ID` ও `META_ACCESS_TOKEN` (backend), `NEXT_PUBLIC_META_PIXEL_ID` (frontend, বদলালে আবার build)
