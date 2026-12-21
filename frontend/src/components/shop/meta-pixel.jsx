"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef } from "react";
import { saveAttribution, track } from "@/lib/tracking";

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

let loaded = false; // অ্যাডের পেজ ও দোকানের layout আলাদা, তাই component বদলালেও মনে থাকতে হয়

export function MetaPixel() {
  const pathname = usePathname();

  useEffect(() => {
    if (!loaded) {
      loaded = true; // প্রথম PageView নিচের স্ক্রিপ্টই পাঠায়
      saveAttribution();
      return;
    }
    track("PageView");
  }, [pathname]);

  if (!/^\d+$/.test(PIXEL_ID ?? "")) return null;
  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq.disablePushState=true;fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
    </Script>
  );
}

export function TrackView({ event, data }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    // Pixel স্ক্রিপ্ট তৈরি হওয়ার সময় দেয়
    const timer = setInterval(() => {
      if (!window.fbq) return;
      track(event, data);
      clearInterval(timer);
    }, 300);
    setTimeout(() => clearInterval(timer), 10_000);
  }, [event, data]);
  return null;
}
