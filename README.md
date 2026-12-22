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
   - প্রথমবার পুরো ক্যাটাগরি ও ১২৩টি ফলের তালিকা বসায় (`backend/prisma/fruits.js`)। এরপর অ্যাডমিন থেকে যা বদলানো বা মোছা হয় তাতে হাত দেয় না
3. দুটি আলাদা টার্মিনালে চালান:
   ```
   cd backend  && pnpm dev     # http://localhost:5000
   cd frontend && pnpm dev     # http://localhost:3100
   ```

## অন্যান্য

- `pnpm db:temp` (backend): MySQL ছাড়াই পরীক্ষার জন্য অস্থায়ী ডাটাবেজ। বন্ধ করলে ডেটা মুছে যায়।
- পাসওয়ার্ড বদলাতে অ্যাডমিনে My account। ভুলে গেলে `.env`-এ `ADMIN_EMAIL` ও নতুন `ADMIN_PASSWORD` দিয়ে `pnpm db:seed` চালান, তারপর মুছে দিন।
- ফলের ছবি Cloudinary-তে থাকে (`.env`-এর `CLOUDINARY_…`)। সেগুলো খালি থাকলে ছবি `backend/uploads/`-এ থাকে। পরে Cloudinary চালু করলে `pnpm db:seed` পুরোনো ছবি তুলে ঠিকানা বদলে দেয়।

- ফলের ছবির উৎস ও লাইসেন্স: `backend/prisma/photos/SOURCES.md`। CC BY ছবিতে ফটোগ্রাফারের নাম দেওয়া বাধ্যতামূলক, তাই `/photo-credits` পেজটি রাখতে হবে

## প্রতিদিনের কাজ (অ্যাডমিন)

1. **Orders:** নতুন অর্ডারে কল করে Confirmed করুন, ডেলিভারি ম্যান বাছুন।
2. **Buying list:** কোন ফল কতটুকু কিনতে হবে। প্রিন্ট করে আড়তে নিয়ে যান।
3. **Purchases:** কেনার পর পরিমাণ, দাম ও গাড়ি ভাড়া লিখুন। স্টক ও গড় কেনা দাম নিজে বদলায়।
4. **Daily rates:** বিক্রির দাম ঠিক করুন।
5. **Deliveries:** ডেলিভারি ম্যান নিজের মোবাইলে দেখেন ও Delivered চাপেন।
6. **Wastage ও Expenses:** নষ্ট ফল ও অন্য খরচ লিখুন।
7. **Profit report:** সব খরচ বাদে আসল লাভ।

স্টক থাকে ফল ধরে (যেমন ৫৪ কেজি আপেল)। প্রতিটি প্যাকের Size বলে দেয় একটি প্যাকে কতটুকু কমবে: ৫০০ গ্রাম = 0.5।
ফলের "Take orders without stock" চালু থাকলে স্টক ছাড়াও অর্ডার নেয়, ঘাটতিটা Buying list-এ আসে।

## বিক্রি বাড়ানো (অ্যাডমিন)

- **Ad pages:** প্রতি অ্যাডের জন্য এক পাতার পেজ (`/l/<নাম>`), অর্ডার ফর্ম সেখানেই। Facebook Ads Manager-এ Website URL-এ page link, আর Tracking-এর URL parameters ঘরে অন্যটা বসান।
- **Ad results:** কোন ক্যাম্পেইনে কত অর্ডার, কত লাভ। অ্যাডের খরচ Expenses-এ Facebook ads ধরনে, ক্যাম্পেইনের হুবহু নামসহ লিখতে হয়।
- **Coupons:** শতাংশ, নির্দিষ্ট টাকা বা ফ্রি ডেলিভারি। অর্ডার বাতিল হলে কুপন ফেরত যায়।
- **ফ্রি ডেলিভারি:** Settings-এ কত টাকা থেকে ফ্রি তা লিখুন। খালি রাখলে বন্ধ।
- **Price on request:** দাম ০ থাকলে সাইটে এটি দেখায়, কেনা যায় না, ক্রেতা "Ask for price" চেপে কাস্টম অর্ডার পাঠায়। Daily rates পেজে "Needs a price" বেছে দাম ও স্টক দিলেই কেনা যায়।
- **মেগা মেনু:** Categories পেজ থেকে তৈরি হয়। দুই স্তর: বড় ক্যাটাগরি, আর "Inside" দিয়ে তার ভেতরেরগুলো। ফল ছাড়া ক্যাটাগরি মেনুতে আসে না। "In season now" আসে ফলের ফর্মের মাস থেকে।
- **কম্বো:** ফলের ফর্মে Combo অংশে ভেতরের ফল যোগ করুন। স্টক ও খরচ সেই ফলগুলো থেকে আসে।
- **Reviews:** শুধু ডেলিভারি পাওয়া ক্রেতা Track order থেকে লিখতে পারেন। Show on site না চাপলে সাইটে আসে না।
- **Unfinished orders:** চেকআউটে নম্বর দিয়েও যারা অর্ডার শেষ করেননি। ৩০ দিন পর নিজে মুছে যায়।

## বিকাশ, নগদ, রকেট, ব্যাংক (হাতে মেলানো)

1. **Payment accounts** পেজে নিজের বিকাশ/নগদ/রকেট নম্বর (Personal, Agent বা Merchant) বা ব্যাংক অ্যাকাউন্ট যোগ করুন। কোনো অ্যাকাউন্ট না থাকলে সাইটে শুধু ক্যাশ অন ডেলিভারি দেখায়।
2. ক্রেতা চেকআউটে মাধ্যম বাছেন। অর্ডারের পরের পাতায় ও Track order-এ নম্বর, টাকার পরিমাণ দেখে টাকা পাঠিয়ে Transaction ID দেন।
3. ড্যাশবোর্ডের **Payments to check** বা Orders-এর **Check payment** ট্যাবে অর্ডার আসে (Telegram চালু থাকলে মেসেজও)। নিজের অ্যাপে TrxID মিলিয়ে **Money received** চেপে যত টাকা পেয়েছেন লিখুন, না পেলে **Not found**।
4. Deliveries, প্যাকিং স্লিপ ও ইনভয়েসে শুধু বাকি টাকাটা তুলতে বলা হয়। বাতিল অর্ডারের টাকা ফেরত দিয়ে **Mark refunded** চাপুন।

একই TrxID দুই অর্ডারে দেওয়া যায় না। ফোনে টাকা পেলে অর্ডারে **Add a payment** দিয়ে নিজে লিখতে পারেন।

## পরীক্ষা

আসল ডাটাবেজে চালাবেন না। `pnpm db:temp` দিয়ে খালি ডাটাবেজ চালু করুন, তারপর অন্য টার্মিনালে:
`DATABASE_URL="mysql://root@127.0.0.1:3307/folhat_test"`, `ADMIN_EMAIL=admin@test.local`, `ADMIN_PASSWORD=test-pass-123`, `PORT=5001`, আর `CLOUDINARY_CLOUD_NAME=` (খালি, যাতে টেস্টের ছবি Cloudinary-তে না যায়) সেট করে
`pnpm db:deploy`, `pnpm db:seed`, `pnpm start`, আর শেষে আরেক টার্মিনালে `pnpm test`।

## Telegram-এ নতুন অর্ডারের মেসেজ

1. Telegram-এ `@BotFather` খুলে `/newbot` পাঠান, নাম দিন। যে token দেবে সেটি `backend/.env`-এ `TELEGRAM_BOT_TOKEN`-এ বসান।
2. নতুন bot-টি খুলে একটি মেসেজ পাঠান (গ্রুপে চাইলে bot-কে গ্রুপে যোগ করে সেখানে লিখুন)।
3. ব্রাউজারে `https://api.telegram.org/bot<TOKEN>/getUpdates` খুলুন। `"chat":{"id":...}`-এর সংখ্যাটি `TELEGRAM_CHAT_ID`-তে বসান (গ্রুপের হলে শুরুতে `-` থাকে)।
4. backend আবার চালু করুন।

## লাইভে

- `backend/.env`: `NODE_ENV=production`, `FRONTEND_URL=https://folhatbd.com`
- `frontend/.env.local`: `NEXT_PUBLIC_SITE_URL=https://folhatbd.com`, তারপর `pnpm build` ও `pnpm start`
- Meta: `META_PIXEL_ID` ও `META_ACCESS_TOKEN` (backend), `NEXT_PUBLIC_META_PIXEL_ID` (frontend, বদলালে আবার build)
