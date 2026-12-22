import { FaqList } from "@/components/shop/faq-list";
import { InfoShell } from "@/components/shop/page-shell";
import { get } from "@/lib/server-api";

export const metadata = { title: "FAQ", description: "অর্ডার, পেমেন্ট ও ডেলিভারি নিয়ে সাধারণ প্রশ্নের উত্তর।", alternates: { canonical: "/faq" } };

export default async function Faq() {
  const faqs = await get("/faqs");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <InfoShell title="FAQ" description={metadata.description} current="/faq">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <FaqList faqs={faqs} flat />
    </InfoShell>
  );
}
