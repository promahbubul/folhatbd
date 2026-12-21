import { InfoShell } from "@/components/shop/page-shell";
import credits from "@/content/photo-credits.json";

export const metadata = { title: "Photo credits", robots: { index: false } };

export default function PhotoCredits() {
  return (
    <InfoShell title="Photo credits" current="/photo-credits" description="Some fruit photos come from Wikimedia Commons. They were cropped and resized. Photos not listed here are our own or free of copyright.">
      <ul className="divide-y border-y">
        {credits.map((c) => (
          <li key={c.page} className="py-3">
            <p className="font-medium">{c.fruit}</p>
            <p className="text-sm text-muted-foreground">
              <a href={c.page} className="underline hover:text-foreground">{c.title}</a> by {c.author}, <a href={c.licenseUrl} className="underline hover:text-foreground">{c.license}</a>
            </p>
          </li>
        ))}
      </ul>
    </InfoShell>
  );
}
