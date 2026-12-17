"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, MessagesSquare } from "lucide-react";
import { Topbar } from "./ui/Topbar";
import { TiltakIcon } from "./ui/TiltakIcon";
import { ProjectEntryChat } from "./ProjectEntryChat";
import { useT } from "@/lib/i18n/context";
import { services, popular } from "@/lib/navigation";
import { useDraftState } from "@/lib/projects";

export function TiltakGrid({ propertyId }: { propertyId: string }) {
  const t = useT();
  const router = useRouter();
  const [view, setView] = useDraftState("selection", { chat: false });
  const path = "/property/" + encodeURIComponent(propertyId);
  return (
    <>
      <Topbar stage={2} title={t("Velg prosjekt", "Choose project")} onBack={() => router.push(path)} />
      <main className="view view-wide">
        <div className="flex flex-wrap justify-between gap-4 items-center">
          <h1 className="page-title">{t("Hva skal du gjøre?", "What are you planning?")}</h1>
          <button className="primary-link" aria-expanded={view.chat} onClick={() => setView({ chat: !view.chat })}>
            <MessagesSquare size={18} />
            {view.chat
              ? t("Lukk rådgiver", "Close adviser")
              : t("Usikker? Spør KI-rådgiveren", "Unsure? Ask the AI adviser")}
          </button>
        </div>
        {view.chat && <ProjectEntryChat propertyId={propertyId} />}
        {[popular, services.filter((item) => !popular.includes(item))].map((group, index) => (
          <section key={index}>
            <h2 className="page-kicker mb-3">
              {index ? t("Andre prosjekter", "More projects") : t("Vanlige prosjekter", "Common projects")}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {group.map((item) => (
                <Link
                  key={item.slug}
                  href={path + "/tiltak/" + item.slug}
                  className="panel flex items-center gap-3 p-4 hover:border-green-500"
                >
                  <span className="project-icon bg-green-50 text-green-600">
                    <TiltakIcon k={item.icon} />
                  </span>
                  <span className="flex-1">
                    <strong className="text-base">{t(item.name, item.name_en)}</strong>
                    <span className="block text-sm text-gray-500 mt-1">{t(item.desc, item.desc_en)}</span>
                  </span>
                  <ArrowRight size={17} />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
