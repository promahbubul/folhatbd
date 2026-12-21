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
    <Carousel setApi={setApi} opts={{ loop: true }} aria-label="Banners" className="overflow-hidden rounded">
      <CarouselContent className="ml-0">
        {banners.map((b, i) => (
          <CarouselItem key={b.id} className="relative flex min-h-80 items-end bg-footer pl-0 lg:min-h-[27rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.image} alt="" fetchPriority={i ? "low" : "high"} loading={i ? "lazy" : "eager"} className="absolute inset-0 size-full object-cover" />
            <div className="relative w-full bg-linear-to-t from-black/85 via-black/60 to-transparent p-5 pt-28 text-white sm:p-8 sm:pt-32">
              <h2 className="text-3xl font-bold text-balance sm:text-4xl">{b.title}</h2>
              {b.subtitle && <p className="mt-2 max-w-lg text-white/90">{b.subtitle}</p>}
              <Link href={b.link} className={buttonVariants({ size: "lg", className: "mt-5 h-11 px-6 text-base" })}>{b.buttonText}</Link>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      {banners.length > 1 && (
        <div className="absolute right-4 bottom-4 flex sm:right-6 sm:bottom-6">
          {banners.map((b, i) => (
            <button key={b.id} type="button" aria-label={`Show banner ${i + 1}`} aria-current={i === index} onClick={() => api?.scrollTo(i)} className="p-2">
              <span className={cn("block h-1 w-6 rounded-full", i === index ? "bg-white" : "bg-white/45")} />
            </button>
          ))}
        </div>
      )}
    </Carousel>
  );
}
