"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

export function Hero({ banners }) {
  const [api, setApi] = useState();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!api) return;
    const onSelect = () => setIndex(api.selectedScrollSnap());
    api.on("select", onSelect);
    return () => api.off("select", onSelect);
  }, [api]);

  return (
    <Carousel setApi={setApi} opts={{ loop: true }} aria-label="Banners" className="overflow-hidden rounded-xl shadow-card">
      <CarouselContent className="ml-0">
        {banners.map((b, i) => (
          <CarouselItem key={b.id} className="relative flex min-h-80 items-end bg-footer pl-0 lg:min-h-[27rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.image} alt="" fetchPriority={i ? "low" : "high"} loading={i ? "lazy" : "eager"} className="absolute inset-0 size-full object-cover" />
            <div className="relative w-full bg-linear-to-t from-black/85 via-black/55 to-transparent p-5 pt-28 text-white sm:p-8 sm:pt-32">
              <h2 className="max-w-xl text-3xl leading-tight font-bold text-balance sm:text-[2.6rem]">{b.title}</h2>
              {b.subtitle && <p className="mt-3 max-w-lg text-lg text-white/90">{b.subtitle}</p>}
              <Link href={b.link} className={buttonVariants({ size: "lg", className: "mt-6 h-12 rounded-full px-7 text-base shadow-lift" })}>{b.buttonText}</Link>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      {banners.length > 1 && (
        <div className="absolute right-4 bottom-4 flex sm:right-6 sm:bottom-6">
          {banners.map((b, i) => (
            <button key={b.id} type="button" aria-label={`Show banner ${i + 1}`} aria-current={i === index} onClick={() => api?.scrollTo(i)} className="p-2">
              <span className={cn("block h-1.5 rounded-full transition-all", i === index ? "w-7 bg-white" : "w-3 bg-white/50")} />
            </button>
          ))}
        </div>
      )}
    </Carousel>
  );
}
