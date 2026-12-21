import { z } from "zod";

const toEnglishDigits = (s) => s.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));

export const phone = z
  .string()
  .transform((s) => toEnglishDigits(s).replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, ""))
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, "Enter a valid 11-digit mobile number"));

const name = z.string().trim().min(2, "Enter your name").max(100);

export const checkoutSchema = z.object({
  customerName: name,
  phone,
  address: z.string().trim().min(8, "Enter your full address: house, road, area").max(500),
  zone: z.enum(["INSIDE_DHAKA", "OUTSIDE_DHAKA"]),
  areaId: z.string(),
  deliveryDate: z.string(),
  deliverySlot: z.string(),
  note: z.string().max(500),
});

export const customOrderSchema = z.object({
  customerName: name,
  phone,
  address: z.string().max(500),
  details: z.string().trim().min(5, "Tell us which fruits and how much").max(2000),
});

export const trackSchema = z.object({ code: z.string().trim().min(5, "Enter your order code"), phone });

export const messageSchema = z.object({ name, phone, body: z.string().trim().min(5, "Write your message").max(2000) });

export const reviewSchema = z.object({
  rating: z.number().min(1, "Choose a rating"),
  name: z.string().trim().min(2, "Enter your name").max(60),
  body: z.string().max(1000),
});
