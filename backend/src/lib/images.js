import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";
import { prisma } from "./prisma.js";
import { uploadDir } from "./utils.js";

// Cloudinary-র তথ্য .env-এ থাকলে ছবি সেখানে যায়, না থাকলে backend/uploads-এ (টেস্টে এভাবেই চলে)
const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key, CLOUDINARY_API_SECRET: api_secret, CLOUDINARY_FOLDER: folder } = env;
export const useCloud = Boolean(cloud_name && api_key && api_secret);
if (useCloud) cloudinary.config({ cloud_name, api_key, api_secret, secure: true });

const LOCAL = /^\/uploads\/[\w-]+\.webp$/;
const CLOUD = `https://res.cloudinary.com/${cloud_name}/image/upload/`;
// বাইরের সাইটের ছবি নেওয়া হয় না
export const isImageUrl = (url) => LOCAL.test(url) || (useCloud && url.startsWith(CLOUD) && /^[\w./-]+$/.test(url.slice(CLOUD.length)));

// ছবি রেখে তার ঠিকানা দেয়। name-এ .webp থাকে না।
export async function storeImage(buffer, name) {
  if (!useCloud) {
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, `${name}.webp`), buffer);
    return `/uploads/${name}.webp`;
  }
  const { secure_url } = await new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ public_id: `${folder}/${name}`, asset_folder: folder, resource_type: "image", timeout: 60_000 }, (err, result) => (err ? reject(new Error(`Cloudinary: ${err.message}`)) : resolve(result)))
      .end(buffer);
  });
  return secure_url;
}

// এই কম্পিউটারের ছবি Cloudinary-তে তুলে ডাটাবেজের ঠিকানা বদলায়। বারবার চালানো নিরাপদ, ফাইল মোছে না।
export async function moveToCloud() {
  if (!useCloud) return;
  const here = { startsWith: "/uploads/" };
  const [photos, banners, landings] = await Promise.all([
    prisma.productImage.findMany({ where: { url: here }, select: { url: true } }),
    prisma.banner.findMany({ where: { image: here }, select: { image: true } }),
    prisma.landing.findMany({ where: { image: here }, select: { image: true } }),
  ]);
  const queue = [...new Set([...photos.map((p) => p.url), ...[...banners, ...landings].map((x) => x.image)])];
  const failed = [];
  let moved = 0;
  const worker = async () => {
    for (let url = queue.pop(); url; url = queue.pop()) {
      try {
        const name = path.basename(url, ".webp");
        const image = await storeImage(await readFile(path.join(uploadDir, `${name}.webp`)), name);
        await prisma.productImage.updateMany({ where: { url }, data: { url: image } });
        await prisma.banner.updateMany({ where: { image: url }, data: { image } });
        await prisma.landing.updateMany({ where: { image: url }, data: { image } });
        moved += 1;
      } catch (err) {
        failed.push(`${url}: ${err.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`${moved}টি ছবি Cloudinary-তে গেছে।`);
  if (failed.length) throw new Error(`${failed.length}টি ছবি যায়নি, আবার চালান:\n${failed.join("\n")}`);
}
