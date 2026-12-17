"use client";

import Image from "next/image";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  FolderOpen,
  Menu,
  X,
  MapPin,
  ClipboardList,
  FileCheck2,
} from "lucide-react";
import { Brand } from "@/components/ui/Brand";
import { LangToggle } from "@/components/ui/LangToggle";
import { TiltakIcon } from "@/components/ui/TiltakIcon";
import { ServicePrice } from "@/components/ServicePrice";
import { useT } from "@/lib/i18n/context";
import { popular, services, useSiteLinks } from "@/lib/navigation";
import { listPropertyIds, useProjectRevision } from "@/lib/projects";
import { ADDRESSES } from "@/lib/data/addresses";
import "./home.css";

export default function HomePage() {
  const t = useT();
  const { start, projects, website } = useSiteLinks();
  const [menu, setMenu] = useState(false);
  const savedHere = useProjectRevision() >= 0 && website && listPropertyIds().length > 0;
  const links = [
    ["tjenester", t("Tjenester", "Services")],
    ["prosess", t("Slik fungerer det", "How it works")],
    ["priser", t("Priser", "Pricing")],
    ["om", t("Om oss", "About us")],
    ["kontakt", t("Kontakt", "Contact")],
  ];
  const steps = [
    [
      MapPin,
      t("Finn eiendommen", "Find the property"),
      t(
        "Søk på adressen, eller prøv en eksempelbolig. Du kan starte uten tegninger.",
        "Search by address or try a sample home. You can start without drawings.",
      ),
    ],
    [
      ClipboardList,
      t("Beskriv planen", "Describe your plans"),
      t(
        "Svar på spørsmål om prosjektet selv, eller få hjelp av KI-rådgiveren.",
        "Answer the project questions yourself or get help from the AI adviser.",
      ),
    ],
    [
      FileCheck2,
      t("Få en vurdering", "Get an assessment"),
      t(
        "Se hva som må avklares. Lagre vurderingen eller be om et tilbud på faglig hjelp.",
        "See what needs checking. Save your assessment or request a quote for professional help.",
      ),
    ],
  ] as const;
  const faqs = [
    [
      t("Må jeg betale for å sjekke?", "Do I pay for the check?"),
      t(
        "Nei. Regelsjekken og vurderingen er gratis. Vi avtaler pris og omfang med deg før et eventuelt oppdrag.",
        "No. The check and assessment are free. We agree the price and scope with you before any paid work.",
      ),
    ],
    [
      t("Er dette en godkjenning fra kommunen?", "Is this municipal approval?"),
      t(
        "Nei. Du får en foreløpig vurdering basert på svarene dine. Planer og lokale bestemmelser må sjekkes separat. Ingenting sendes til kommunen.",
        "No. You get an initial assessment based on your answers. Local plans and conditions need separate checks. Nothing is sent to the municipality.",
      ),
    ],
    [
      t("Hva hvis jeg ikke har tegninger?", "What if I have no drawings?"),
      t(
        "Start med det du vet. Kommunens byggesaksarkiv kan ha de sist godkjente tegningene. En rådgiver kan hjelpe med å avklare hva som mangler.",
        "Start with what you know. The municipal building archive may have the latest approved drawings. An adviser can help identify what is missing.",
      ),
    ],
    [
      t("Kan jeg fortsette senere?", "Can I return later?"),
      t(
        "Ja, på samme enhet og i samme nettleser under Mine prosjekter. Sletting av nettleserdata fjerner utkastene.",
        "Yes, under My projects in the same browser on the same device. Clearing browser data removes drafts.",
      ),
    ],
  ];
  return (
    <div className="site">
      <header className="relative z-20 bg-white">
        <div className="inner flex h-[74px] items-center justify-between gap-2">
          <Brand />
          <nav
            id="navigation"
            className={menu ? "site-nav open" : "site-nav"}
            aria-label={t("Hovedmeny", "Main menu")}
          >
            {links.map(([id, title]) => (
              <a key={id} href={"#" + id} onClick={() => setMenu(false)}>
                {title}
              </a>
            ))}
            <a href={projects} className="lg:hidden">
              {t("Mine prosjekter", "My projects")}
            </a>
          </nav>
          <div className="flex items-center gap-2 md:gap-4">
            <LangToggle />
            <a href={projects} className="hidden lg:flex items-center gap-2 font-semibold text-sm">
              <FolderOpen size={18} />
              {t("Mine prosjekter", "My projects")}
            </a>
            <button
              aria-label={t("Meny", "Menu")}
              aria-expanded={menu}
              aria-controls="navigation"
              onClick={() => setMenu(!menu)}
              className="lg:hidden p-2"
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className="hero">
          <Image
            src="/soknadsklar-home.webp"
            alt={t("Moderne norsk trehus", "Contemporary Norwegian timber house")}
            fill
            priority
            sizes="100vw"
            className="object-cover object-[65%_center]"
          />
          <div className="inner relative z-10">
            <h1>Søknadsklar</h1>
            <p className="hero-line">{t("Finn ut hva du kan bygge.", "Find out what you can build.")}</p>
            <p className="max-w-[475px] leading-7 text-base md:text-lg mt-5">
              {t(
                "Sjekk om du må søke kommunen, hva du trenger av dokumentasjon og når du bør få faglig hjelp.",
                "Check whether you need a building permit, what documents to gather and when to get professional advice.",
              )}
            </p>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4 mt-8">
              <a className="primary-link" href={start()}>
                {t("Start gratis regelsjekk", "Start free permit check")} <ArrowRight size={19} />
              </a>
              <a className="inline-flex gap-2 items-center text-sm font-semibold py-2" href="#tjenester">
                {t("Se våre tjenester", "Explore services")} <ChevronDown size={17} />
              </a>
            </div>
          </div>
        </section>
        {savedHere && (
          <a className="inner block py-4 underline" href="/projects">
            {t("Åpne tidligere utkast på nettsiden", "Open older drafts on the website")}
          </a>
        )}
        <section className="inner band" id="tjenester">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2>{t("Hva planlegger du?", "What are you planning?")}</h2>
            <a href="#priser" className="text-link flex gap-2">
              {t("Alle tjenester og priser", "All services and pricing")} <ArrowRight size={16} />
            </a>
          </div>
          <div className="popular">
            {popular.map((item) => (
              <a key={item.slug} href={start(item.slug)}>
                <TiltakIcon k={item.icon} />
                <span>{t(item.name, item.name_en)}</span>
                <ArrowUpRight size={17} />
              </a>
            ))}
          </div>
        </section>
        <section className="bg-[#f4f4ed]" id="prosess">
          <div className="inner band">
            <p className="page-kicker">{links[1][1]}</p>
            <h2>{t("Fra idé til neste steg", "From idea to next step")}</h2>
            <div className="grid md:grid-cols-3 gap-7 md:gap-16 mt-9">
              {steps.map(([Icon, title, body], i) => (
                <div key={title}>
                  <Icon size={27} strokeWidth={1.5} />
                  <h3 className="mt-4 mb-2">
                    {i + 1}. {title}
                  </h3>
                  <p>{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="bg-green-700 text-white">
          <div className="inner band split">
            <div>
              <p className="text-[#efba90] font-bold text-sm">
                {t("Eksempel", "Example")} · {ADDRESSES[0].street}
              </p>
              <h2>{t("Åpne mellom kjøkken og stue?", "Opening up the kitchen?")}</h2>
            </div>
            <div>
              <p>
                {t(
                  "Du vil lage en åpning i en vegg, men vet ikke om den er bærende. Prøv regelsjekken med en eksempelbolig og se hva som bør avklares før du går videre.",
                  "You want to open up a wall but are unsure whether it carries a load. Try the live check with a sample property and see what to clarify first.",
                )}
              </p>
              <a
                href={start("vegg") + "&example=1"}
                className="inline-flex gap-2 items-center font-semibold mt-5 underline underline-offset-4"
              >
                {t("Prøv eksempelet", "Try the example")}
                <ArrowRight size={18} />
              </a>
            </div>
          </div>
        </section>
        <section className="inner band split" id="priser">
          <div>
            <p className="page-kicker">{links[2][1]}</p>
            <h2>{t("Gratis å komme i gang", "Free to get started")}</h2>
            <p>
              {t(
                "Regelsjekk og nedlastbar vurdering koster 0 kr. Faglig bistand er valgfritt. Prisene er anslag, ikke et bindende tilbud. Omfang og totalpris avklares før bestilling.",
                "The permit check and downloadable assessment cost NOK 0. Professional help is optional. Estimates are not binding quotes. Scope and total cost are agreed before ordering.",
              )}
            </p>
          </div>
          <div>
            <h3>{t("Anslag for faglig bistand", "Estimated professional fees")}</h3>
            <div className="price-list">
              <div className="price-heading" aria-hidden="true">
                <span>{t("Tjeneste", "Service")}</span>
                <span>{t("Ekskl. mva.", "Excl. VAT")}</span>
                <span>{t("Inkl. mva.", "Incl. VAT")}</span>
              </div>
              {services.map((item) => (
                <a key={item.slug} href={start(item.slug)} className="price-row">
                  <span>{t(item.name, item.name_en)}</span>
                  <ServicePrice slug={item.slug!} columns />
                  <ArrowUpRight size={16} />
                </a>
              ))}
            </div>
          </div>
        </section>
        <section className="bg-green-50" id="om">
          <div className="inner band split">
            <div>
              <p className="page-kicker">{links[3][1]}</p>
              <h2>{t("Teamet bak Søknadsklar", "Behind Søknadsklar")}</h2>
              <p>
                {t(
                  "Søknadsklar er en tjeneste fra Bygg Kontroll og Prosjektering AS i Lillestrøm. Vi kombinerer erfaring fra byggesaker og prosjektering med digital utvikling.",
                  "Søknadsklar is a service from Bygg Kontroll og Prosjektering AS in Lillestrøm. We bring building permit and design experience together with software development.",
                )}
              </p>
            </div>
            <dl>
              {[
                [
                  "Abdul Haseeb Rahimi",
                  t("Kundeansvar og forretningsutvikling", "Customer relations and business development"),
                ],
                ["Miad Ahmadyar", t("Byggesak, prosjektering og produkt", "Building permits, design and product")],
                ["Sara Wacławiec", t("Teknologiledelse og rådgivning", "Technology lead and consultant")],
              ].map(([name, role]) => (
                <div key={name} className="py-3 border-b border-green-300">
                  <dt className="font-bold">{name}</dt>
                  <dd>{role}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
        <section className="inner band split">
          <h2>{t("Ofte stilte spørsmål", "Common questions")}</h2>
          <div>
            {faqs.map(([q, a]) => (
              <details key={q} className="border-b border-gray-200 py-4">
                <summary className="font-semibold">{q}</summary>
                <p className="mt-3">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer id="kontakt" className="bg-green-700 text-white">
        <div className="inner band grid sm:grid-cols-2 lg:grid-cols-3 gap-8 text-sm">
          <div>
            <Brand inverse />
            <p className="mt-5">
              Bygg Kontroll og Prosjektering AS
              <br />
              Org.nr. 834 635 542
              <br />
              Trondheimsveien 531, 2016 Frogner
            </p>
          </div>
          <div>
            <h3>{links[4][1]}</h3>
            <a href="mailto:post@soknadsklar.no">post@soknadsklar.no</a>
          </div>
          <div className="flex flex-col gap-3">
            <a href="/personvern">{t("Personvern", "Privacy")}</a>
            <a href="/vilkar">{t("Vilkår", "Terms")}</a>
            <a href={projects}>{t("Mine prosjekter", "My projects")}</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
