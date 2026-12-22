"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { FruitImage } from "@/components/shop/fruit-image";
import { api } from "@/lib/api";
import { taka } from "@/lib/format";
import { cn } from "@/lib/utils";

// লেখা থামার একটু পরে খোঁজে, প্রতিটি অক্ষরে নয়
function useSettled(value, wait = 200) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), wait);
    return () => clearTimeout(timer);
  }, [value, wait]);
  return settled;
}

const resultsLink = (q) => `/products?q=${encodeURIComponent(q)}`;

export function SearchBox() {
  const router = useRouter();
  const id = useId();
  const box = useRef(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [top, setTop] = useState(0);
  const q = useSettled(text.trim());
  const { data, isFetching } = useQuery({
    queryKey: ["search", q],
    queryFn: () => api.get("/search", { params: { q: q || undefined } }),
    enabled: open,
    staleTime: 60_000,
    placeholderData: (old) => old,
  });

  // কিবোর্ডে ওপর-নিচ করা যায় এমন সারি: ফল, তারপর "সব ফলাফল"
  const rows = [...(data?.products ?? []).map((p) => `/products/${p.slug}`), ...(q ? [resultsLink(q)] : [])];
  const go = (href) => {
    setOpen(false);
    box.current?.querySelector("input")?.blur();
    router.push(href);
  };

  useEffect(() => {
    if (!open) return;
    const place = () => setTop(box.current.getBoundingClientRect().bottom);
    place();
    const outside = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  const onKeyDown = (e) => {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (rows.length ? (i + step + rows.length) % rows.length : -1));
    }
  };
  const onSubmit = (e) => {
    e.preventDefault();
    if (active >= 0 && rows[active]) return go(rows[active]);
    if (text.trim()) go(resultsLink(text.trim()));
  };

  const shown = open && data;
  return (
    <form ref={box} role="search" onSubmit={onSubmit} className="relative min-w-0 flex-1 md:max-w-xl">
      <div className={cn("flex h-11 items-center gap-2 rounded-full border border-transparent bg-muted px-4 transition-colors focus-within:border-primary/40 focus-within:bg-card", shown && "border-primary/40 bg-card")}>
        {isFetching && open ? <Loader2 className="size-4.5 shrink-0 animate-spin text-muted-foreground" /> : <Search className="size-4.5 shrink-0 text-muted-foreground" />}
        <input
          name="q"
          type="search"
          value={text}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search fruits, e.g. আম"
          aria-label="Search fruits"
          role="combobox"
          aria-expanded={!!shown}
          aria-controls={`${id}-list`}
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        {text && <button type="button" aria-label="Clear search" onClick={() => { setText(""); setActive(-1); box.current.querySelector("input").focus(); }} className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><X className="size-4" /></button>}
      </div>

      {shown && (
        <div style={{ "--top": `${top + 8}px` }} className="z-50 max-h-[calc(100dvh-var(--top)-1rem)] overflow-y-auto rounded-xl border bg-card shadow-lift max-md:fixed max-md:inset-x-2 max-md:top-(--top) md:absolute md:inset-x-0 md:top-full md:mt-2">
          {data.categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
              <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Categories</span>
              {data.categories.map((c) => <Link key={c.slug} href={`/products?category=${c.slug}`} onClick={() => setOpen(false)} className="rounded-full border px-3 py-1 text-sm font-medium hover:border-primary hover:text-primary">{c.name}</Link>)}
            </div>
          )}
          <p className="px-4 pt-3 pb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{q ? "Fruits" : "Popular fruits"}</p>
          {data.products.length ? (
            <ul id={`${id}-list`} role="listbox" aria-label="Suggestions" className="px-2 pb-2">
              {data.products.map((p, i) => (
                <li key={p.slug} id={`${id}-${i}`} role="option" aria-selected={active === i}>
                  <Link href={`/products/${p.slug}`} onClick={() => setOpen(false)} onMouseEnter={() => setActive(i)} className={cn("flex items-center gap-3 rounded-lg p-2", active === i && "bg-secondary")}>
                    <FruitImage src={p.image} alt="" className="size-12 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block truncate text-sm text-muted-foreground">{p.category} · {p.label}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      {p.price ? <span className="block font-bold text-primary">{taka(p.price)}</span> : <span className="block text-sm text-muted-foreground italic">Ask for price</span>}
                      {p.price > 0 && !p.inStock && <span className="block text-xs text-muted-foreground">Out of stock</span>}
                      {p.comparePrice > p.price && p.inStock && <s className="block text-xs text-muted-foreground">{taka(p.comparePrice)}</s>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-4 pt-1 pb-4 text-sm">
              <p className="text-muted-foreground">No fruit matches &ldquo;{q}&rdquo;.</p>
              <Link href={`/custom-order?fruit=${encodeURIComponent(q)}`} onClick={() => setOpen(false)} className="mt-1 inline-flex items-center gap-1 font-semibold text-primary">Ask for it in a custom order <ArrowRight className="size-4" /></Link>
            </div>
          )}
          {q && data.products.length > 0 && (
            <Link id={`${id}-${rows.length - 1}`} href={resultsLink(q)} onClick={() => setOpen(false)} onMouseEnter={() => setActive(rows.length - 1)} className={cn("flex items-center justify-between border-t px-4 py-3 text-sm font-semibold text-primary", active === rows.length - 1 && "bg-secondary")}>
              See all {data.total} results for &ldquo;{q}&rdquo; <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
      )}
    </form>
  );
}
