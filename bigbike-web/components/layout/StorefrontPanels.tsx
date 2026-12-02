"use client";

import dynamic from "next/dynamic";
import { useHeaderUi } from "@/components/layout/HeaderUiContext";
import type { SearchShortcuts } from "@/components/layout/search/types";

const SearchToggle = dynamic(() => import("./SearchToggle").then((mod) => mod.SearchToggle), {
  ssr: false,
});
const MobileCartSheet = dynamic(
  () => import("./MobileCartSheet").then((mod) => mod.MobileCartSheet),
  { ssr: false },
);

export function StorefrontPanels({ shortcuts }: { shortcuts: SearchShortcuts }) {
  const { activePanel } = useHeaderUi();
  return (
    <>
      {activePanel === "search" && <SearchToggle shortcuts={shortcuts} />}
      {activePanel === "cart" && <MobileCartSheet />}
    </>
  );
}
