"use client";

import { Minus, Plus } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribeDesktop(onChange: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getDesktopSnapshot() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

type FooterSection = {
  value: "menu" | "support" | "social" | "about";
  title: ReactNode;
  content: ReactNode;
};

/** One navigation tree: compact on phones, fully expanded on desktop.
 * forceMount keeps every link in the HTML; hidden + inert prevents keyboard
 * focus from entering a collapsed panel. Mobile choices survive resizing. */
export function FooterSections({
  contact,
  sections,
}: {
  contact: ReactNode;
  sections: FooterSection[];
}) {
  const desktop = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, () => false);
  const [expanded, setExpanded] = useState<string[]>(["social"]);

  return (
    <Accordion
      type="multiple"
      value={desktop ? sections.map((section) => section.value) : expanded}
      onValueChange={setExpanded}
      className="grid grid-cols-1 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-6"
    >
      <div className="min-w-0 pb-6 lg:col-span-4 lg:pb-0">{contact}</div>
      {sections.map((section) => {
        const open = desktop || expanded.includes(section.value);
        return (
          <AccordionItem
            key={section.value}
            value={section.value}
            data-footer-section={section.value}
            {...{ [`data-footer-${section.value}`]: "" }}
            className={cn(
              "min-w-0 border-b border-white/15 lg:border-b-0",
              section.value === "menu" && "border-t lg:col-span-3 lg:border-t-0",
              section.value === "support" && "lg:col-span-3",
              section.value === "social" && "lg:col-span-2",
              section.value === "about" && "lg:col-span-12 lg:border-t lg:pt-5",
            )}
          >
            <AccordionTrigger
              disabled={desktop}
              tabIndex={desktop ? -1 : undefined}
              className="group min-h-14 justify-start gap-3 py-3 text-left text-white hover:no-underline focus-visible:outline-white disabled:cursor-default disabled:opacity-100 lg:mb-3 lg:min-h-11 lg:py-0"
              indicator={
                <span
                  key="indicator"
                  className="order-first shrink-0 text-brand-on-dark lg:hidden"
                  aria-hidden
                >
                  <Plus className="h-4 w-4 group-data-[state=open]:hidden" />
                  <Minus className="hidden h-4 w-4 group-data-[state=open]:block" />
                </span>
              }
            >
              <span key="title">{section.title}</span>
            </AccordionTrigger>
            <AccordionContent
              forceMount
              data-footer-content
              aria-hidden={!open}
              inert={!open}
              panelClassName="data-[state=closed]:hidden lg:block! lg:h-auto lg:animate-none"
              className="pb-5 text-a4-content leading-body lg:pb-0"
            >
              {section.content}
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
