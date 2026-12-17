"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { ReactNode, useEffect } from "react";
import { useT } from "@/lib/i18n/context";
import { useSiteLinks } from "@/lib/navigation";
import { useStorageFailure } from "@/lib/projects";
import { Brand } from "./Brand";
import { LangToggle } from "./LangToggle";

interface TopbarProps {
  title?: string;
  back?: boolean;
  stage?: number;
  screen?: string | number;
  right?: ReactNode;
  onBack?: () => void;
}

export function Topbar({ title = "", back = true, right, stage, screen, onBack }: TopbarProps) {
  const router = useRouter();
  const path = usePathname();
  const t = useT();
  const storageFailed = useStorageFailure();

  const links = useSiteLinks();
  const stages = [
    t("Eiendom", "Property"),
    t("Prosjekt", "Project"),
    t("Opplysninger", "Details"),
    t("Vurdering", "Assessment"),
    t("Få hjelp", "Get help"),
  ];
  useEffect(() => {
    const main = document.querySelector("main, .view");
    if (main instanceof HTMLElement) {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }, [stage, screen]);
  return (
    <header className="sticky top-0 z-20 shrink-0 border-b border-gray-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-[1220px] items-center gap-2 md:gap-4 px-3 md:h-[72px] md:px-8">
        {back && (
          <button
            type="button"
            aria-label={t("Tilbake", "Back")}
            onClick={onBack ?? (() => router.back())}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[5px] border border-gray-200 bg-white transition-colors hover:bg-gray-50"
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
          </button>
        )}

        <div className="hidden md:block">
          <Brand />
        </div>
        {title ? (
          <div className="min-w-0 flex-1 truncate border-l border-gray-200 pl-4 text-sm font-semibold text-gray-700 md:ml-2">
            {title}
          </div>
        ) : (
          <>
            <div className="flex-1 md:hidden text-[15px] font-bold">
              <a href={links.home}>Søknadsklar</a>
            </div>
            <div className="hidden flex-1 md:block" />
          </>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {right}
          {path !== "/projects" && (
            <Link
              href="/projects"
              title={t("Mine prosjekter", "My projects")}
              aria-label={t("Mine prosjekter", "My projects")}
              className="flex gap-2 items-center p-2 text-sm font-semibold"
            >
              <FolderOpen size={19} />
              <span className="hidden lg:block">{t("Mine prosjekter", "My projects")}</span>
            </Link>
          )}
          <LangToggle />
        </div>
      </div>
      {stage && (
        <ol
          className="mx-auto max-w-[780px] px-4 grid grid-cols-5 gap-1 pb-2"
          aria-label={t("Fremdrift", "Progress")}
        >
          {stages.map((name, i) => (
            <li
              key={name}
              aria-current={i + 1 === stage ? "step" : undefined}
              className={
                "text-center text-xs border-t-[3px] pt-1.5 " +
                (i < stage ? "border-green-500 font-semibold" : "border-gray-200 text-gray-500")
              }
            >
              <span className="hidden sm:inline">{i + 1}. </span>
              <span className="hidden sm:inline">{name}</span>
              <span className="sm:hidden">{i + 1}</span>
            </li>
          ))}
        </ol>
      )}
      {stage && (
        <p className="sm:hidden text-center text-xs pb-2 font-semibold">
          {t("Steg", "Step")} {stage} / 5 · {stages[stage - 1]}
        </p>
      )}
      {storageFailed && (
        <p role="alert" className="bg-amber-50 p-3 text-sm">
          {t(
            "Nettleseren kunne ikke lagre utkastet. Hold siden åpen og ta vare på svarene dine.",
            "Your browser could not save this draft. Keep this page open and keep a copy of your answers.",
          )}
        </p>
      )}
    </header>
  );
}
