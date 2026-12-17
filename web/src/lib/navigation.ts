"use client";

import { useSyncExternalStore } from "react";
import { useLang } from "./i18n/context";
import { TILTAK } from "./data/tiltak";

export const services = TILTAK.filter((item) => item.available && !item.hidden && item.slug);
export const popular = ["vegg", "kjeller", "tilbygg", "garasje", "bruksendring"].map(
  (slug) => services.find((item) => item.slug === slug)!,
);

const subscribe = () => () => {};
export function useSiteLinks() {
  const { lang } = useLang();
  const host = useSyncExternalStore(
    subscribe,
    () => location.hostname,
    () => "",
  );
  const website = ["soknadsklar.no", "www.soknadsklar.no"].includes(host);
  const app = website ? "https://app.soknadsklar.no" : "";
  return {
    home: host === "app.soknadsklar.no" ? "https://soknadsklar.no/?lang=" + lang : "/",
    start: (slug?: string | null) =>
      app + "/address?lang=" + lang + (slug ? "&project=" + encodeURIComponent(slug) : ""),
    projects: app + "/projects?lang=" + lang,
    website,
  };
}
