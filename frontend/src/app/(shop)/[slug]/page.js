import { notFound } from "next/navigation";
import { InfoShell } from "@/components/shop/page-shell";
import { RichText } from "@/components/shop/markdown";
import { shortDate, taka } from "@/lib/format";
import { get } from "@/lib/server-api";

const load = async (params) => {
  const { slug } = await params;
  return /^[a-z0-9-]+$/.test(slug) ? get(`/pages/${slug}`) : null;
};

export async function generateMetadata({ params }) {
  const page = await load(params);
  return page ? { title: page.title, description: page.description ?? undefined, alternates: { canonical: `/${page.slug}` } } : { title: "Page not found" };
}

export default async function InfoPage({ params }) {
  const page = await load(params);
  if (!page) notFound();
  const [settings, areas] = await Promise.all([get("/settings"), get("/areas")]);
  return (
    <InfoShell title={page.title} description={page.description} current={`/${page.slug}`}>
      {page.slug === "delivery" && (
        <table className="mb-8 w-full border-y text-left">
          <thead><tr className="border-b text-sm text-muted-foreground"><th className="py-2 font-medium">Area</th><th className="font-medium">Charge</th><th className="font-medium">Time</th></tr></thead>
          <tbody className="divide-y">
            <tr><td className="py-2.5 font-medium">Inside Dhaka</td><td>{taka(settings.deliveryInsideDhaka)}</td><td>{settings.timeInsideDhaka || "We will call you"}</td></tr>
            <tr><td className="py-2.5 font-medium">Outside Dhaka</td><td>{taka(settings.deliveryOutsideDhaka)}</td><td>{settings.timeOutsideDhaka || "We will call you"}</td></tr>
            {areas.map((a) => <tr key={a.id}><td className="py-2.5 font-medium">{a.name}</td><td>{taka(a.charge)}</td><td>{(a.zone === "INSIDE_DHAKA" ? settings.timeInsideDhaka : settings.timeOutsideDhaka) || "We will call you"}</td></tr>)}
          </tbody>
        </table>
      )}
      {page.slug === "delivery" && (settings.freeInsideDhaka || settings.freeOutsideDhaka) && (
        <p className="mb-8 font-medium">
          Free delivery: {[settings.freeInsideDhaka && `inside Dhaka on orders from ${taka(settings.freeInsideDhaka)}`, settings.freeOutsideDhaka && `outside Dhaka on orders from ${taka(settings.freeOutsideDhaka)}`].filter(Boolean).join(", ")}.
        </p>
      )}
      <RichText>{page.body}</RichText>
      <p className="mt-10 border-t pt-4 text-sm text-muted-foreground">Last updated {shortDate(page.updatedAt)} {new Date(page.updatedAt).getFullYear()}</p>
    </InfoShell>
  );
}
