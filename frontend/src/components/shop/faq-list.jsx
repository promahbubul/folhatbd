"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

import { cn } from "@/lib/utils";

export function FaqList({ faqs, flat }) {
  return (
    <Accordion className={cn("overflow-hidden", flat ? "-mx-2" : "rounded-xl border bg-card shadow-card")}>
      {faqs.map((f) => (
        <AccordionItem key={f.id} value={f.id} className="px-5 data-open:bg-secondary/40">
          <AccordionTrigger className="py-4 text-base font-semibold hover:no-underline">{f.question}</AccordionTrigger>
          <AccordionContent className="text-base whitespace-pre-line text-muted-foreground">{f.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
