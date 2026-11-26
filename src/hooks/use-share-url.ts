import { useEffect, useState } from "react";
import { OVERVIEW_TAB } from "@/lib/client/store";

const urlFor = (id: string) => {
  const url = new URL(window.location.href);
  if (id === OVERVIEW_TAB) url.searchParams.delete("d");
  else url.searchParams.set("d", id);
  return url;
};

// The URL follows the active tab so it can be shared (?d=<id> is read in the store).
export const useShareUrl = (activeTab: string, ready: boolean) => {
  useEffect(() => {
    if (ready) window.history.replaceState(null, "", urlFor(activeTab));
  }, [activeTab, ready]);
};

export const useShareLink = (id: string) => {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    await navigator.clipboard.writeText(urlFor(id).toString()).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return { copied, share };
};
