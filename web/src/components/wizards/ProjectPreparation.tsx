"use client";

import { useState } from "react";
import { useLang, useT } from "@/lib/i18n/context";
import { TILTAK } from "@/lib/data/tiltak";
import { ServicePrice } from "../ServicePrice";
import { useDraftState } from "@/lib/projects";
import { Topbar } from "@/components/ui/Topbar";
import { Button } from "@/components/ui/Button";
import { CaseSubmission } from "./CaseSubmission";
import { DrawingUpload } from "./DrawingUpload";
import { callArchitectAgent, type ArchitectAssessment } from "@/lib/api/aiArchitect";
import { callEngineerAgent, type EngineerAssessment } from "@/lib/api/aiEngineer";
import { runAiReview } from "@/lib/ai/review";
import { FALLBACK_ARCHITECT, FALLBACK_ENGINEER } from "@/lib/ai/fallbacks";
import { sessionFetch } from "@/lib/api/session";
import { saveDocument, downloadBlob } from "@/lib/documents";
import type { Address } from "@/lib/data/addresses";
import type { TiltakResult } from "@/lib/api/evaluate";
import { PREPARATION } from "@/lib/data/preparation";

const cellarChecks = {
  plans: "Godkjente tegninger og vedtak",
  measures: "Målsatt plan og snitt for eksisterende og ny bruk",
  window: "Vinduer, dagslys og rømning dokumentert eller avklart",
  moisture: "Fukt og ventilasjon dokumentert",
  radon: "Radonrapport / relevans for bruken avklart",
  scope: "Eierforhold, omfang og eventuell oppdeling avklart",
};
const wallChecks = {
  plans: "Godkjente eksisterende tegninger",
  photos: "Bilder og mål fra stedet",
  consent: "Samtykke fra eier/sameie/borettslag avklart",
  survey: "Befaring, materialer og lastvei kontrollert av fagperson",
  design: "Konstruksjonsberegninger og arbeidstegninger fra RIB",
  fire: "Brann, lyd og tekniske installasjoner avklart",
  applicant: "Ansvarlig søker og øvrige ansvarlige foretak engasjert",
  application: "Søknadsvedlegg og erklæringer kontrollert av ansvarlig søker",
};

type Review = { fingerprint: string; session: string | null; names: string[] } & (
  | { architect: ArchitectAssessment; engineer: EngineerAssessment }
  | { architect?: never; engineer?: never }
);
type Case = {
  details: Record<string, string>;
  checklist: Record<string, boolean>;
  review: Review | null;
  screen: "details" | "upload" | "summary";
};
type Props = { p: Address; result: TiltakResult; onBack: () => void; slug: string };

const checkLabels: Record<string, string[]> = {
  vegg: [
    "Approved drawings",
    "Site photos and measurements",
    "Owner or association consent",
    "Site survey and load path verified",
    "Structural calculations and drawings",
    "Fire, sound and utilities checked",
    "Responsible firms engaged",
    "Application documents checked",
  ],
  kjeller: [
    "Approved plans and decision",
    "Measured plans and sections",
    "Daylight and escape routes",
    "Moisture and ventilation",
    "Radon documentation",
    "Ownership, scope and subdivision",
  ],
  bruksendring: [
    "Approved drawings and decision",
    "Existing and proposed plans",
    "Technical requirements",
    "Planning and heritage",
    "Specialist reports",
    "Ownership, scope and responsibilities",
  ],
  garasje: ["Planning and site coverage", "Area, heights and distances", "Access, services, fire and ground"],
  tilbygg: ["Planning and site coverage", "Dimensions and distances", "Loads, fire, foundation and use"],
  anneks: ["Use and overnight stays", "Site coverage and setbacks", "Dimensions, fire, utilities and foundation"],
  fasade: [
    "Local plan and heritage",
    "Existing and proposed appearance",
    "Structure, fire, clearances and consent",
  ],
  tak: ["Plan, height and heritage", "Loads and moisture", "Attic use, stairs and escape routes"],
  boenhet: ["Approved use and separation", "Parking and outdoor area", "Fire, sound, access and responsibilities"],
  levegg: ["Dimensions and setbacks", "Plan and visibility", "Foundation and wind loads"],
  brygge: ["Plan and shoreline limits", "Ownership and permits", "Environment, seabed and foundations"],
  geolograpport: ["Project scope", "Reports and hazard maps", "Need for survey"],
  tilleggsdel: [
    "Approved current use",
    "Height, daylight, escape routes and ventilation",
    "Moisture, radon, fire, structure and separation",
  ],
  vindu: ["Heritage and facade rules", "Loads and fire compartments", "Daylight, escape routes and owner consent"],
  andre: ["Scope and location", "Plans and approved use", "Professionals and permissions"],
};
export function ProjectPreparation({ p, result, onBack, slug }: Props) {
  const t = useT();
  const { lang } = useLang();
  const item = TILTAK.find((i) => i.slug === slug);
  const title = item ? t(item.name, item.name_en) : t("Prosjekt", "Project");
  const structural = slug === "vegg" && ["professional", "clarify"].includes(result.outcome ?? "clarify");
  const guide = PREPARATION[slug];
  const checks: Record<string, string> = structural
    ? wallChecks
    : guide
      ? Object.fromEntries(guide.checks.map((label, i) => ["check" + i, label]))
      : slug === "bruksendring"
        ? {
            plans: "Godkjente tegninger og vedtak",
            measures: "Eksisterende og foreslåtte planer og snitt",
            window: "Tekniske krav for ny bruk dokumentert",
            moisture: "Plan og vernestatus avklart",
            radon: "Fagrapporter avklart",
            scope: "Eierforhold, søknadsomfang og ansvar avklart",
          }
        : cellarChecks;
  const [wall] = useDraftState("wallContext", { home: "", position: "", drawings: "" });
  const [brief] = useDraftState("chatBrief", { notes: "" });
  const [draft, setDraft] = useDraftState<Case>("professionalCase", {
    details: {},
    checklist: {},
    review: null,
    screen: "details",
  });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [saved, setSaved] = useState(false);
  const input = result.input as Record<string, unknown>;
  const floor = { kjeller: "Kjeller", forste: "Første etasje", ovre: "Øvre etasje" }[String(input.etasje)];
  const details: Record<string, string> = {
    ...draft.details,
    notes: slug === "andre" ? String(input.beskrivelse ?? "") : (draft.details.notes ?? brief.notes),
    ...(slug === "vegg"
      ? {
          home: wall.home,
          drawings: wall.drawings,
          position: wall.position || draft.details.position || "",
          floor: floor || draft.details.floor || "",
        }
      : {}),
  };
  const fingerprint = JSON.stringify({ input, details, address: p.street, bygg: p.bygg });
  const review = draft.review?.fingerprint === fingerprint ? draft.review : null;
  const screen = draft.screen === "summary" && !review ? "details" : draft.screen;
  function changeScreen(next: Case["screen"]) {
    setError("");
    setSaved(false);
    setDraft({ ...draft, screen: next });
  }
  const address = (p.bygg.demo ? "DEMO · " : "") + p.street + ", " + p.postal + " " + p.city;
  const fields: Record<string, string> = {};
  if (slug === "vegg") {
    if (wall.home === "apartment") fields.unit = t("Leilighet eller seksjon", "Apartment or unit");
    if (!floor) fields.floor = t("Etasje", "Floor");
    fields.thickness = t("Veggtykkelse (cm)", "Wall thickness (cm)");
    fields.height = t("Åpningshøyde (m)", "Opening height (m)");
    fields.engineerFirm = t("Kontaktet konstruktør", "Structural engineer contacted");
  }
  if (slug !== "vegg" || !wall.position)
    fields.position = t("Plassering på eiendommen", "Location on the property");
  fields.applicantFirm = t("Ønsket rådgiver eller oppfølging", "Preferred adviser or follow-up");
  function update(key: string, value: string) {
    setSaved(false);
    setDraft({ ...draft, review: null, details: { ...draft.details, [key]: value } });
  }
  async function analyse(session: string | null, withAI: boolean, names: string[]) {
    if (!withAI) {
      setDraft({ ...draft, screen: "summary", review: { fingerprint, session, names } });
      return;
    }
    setBusy(
      session
        ? t("KI gjennomgår vedlegg og svar…", "AI is reviewing files and answers…")
        : t("KI gjennomgår svar uten tegninger…", "AI is reviewing answers without drawings…"),
    );
    const project: Record<string, unknown> = { ...input, details };
    if (slug === "bruksendring") {
      delete project.inngrep_baerende;
      delete project.verneverdig;
    }
    const base = {
      slug,
      language: lang,
      address: p.street,
      gnr: Number(p.matrikkel.gnr),
      bnr: Number(p.matrikkel.bnr),
      kommune: p.matrikkel.kommune,
      bygg: p.bygg as Record<string, unknown>,
      project,
      session_id: session,
    };
    try {
      const reviewed = await runAiReview(
        () => callArchitectAgent(base),
        (architect_summary) => callEngineerAgent({ ...base, architect_summary }),
        { architect: FALLBACK_ARCHITECT, engineer: FALLBACK_ENGINEER },
        () => setBusy(t("KI kontrollerer tekniske spørsmål…", "AI is checking technical questions…")),
      );
      setDraft({ ...draft, screen: "summary", review: { ...reviewed, fingerprint, session, names } });
    } finally {
      setBusy("");
    }
  }
  const active = screen === "summary" ? review : null;
  const reviewData = active?.architect ? { architect: active.architect, engineer: active.engineer } : {};
  const shared = { details, checklist: draft.checklist, checklist_labels: checks, ...reviewData };
  async function download() {
    setDownloading(true);
    setError("");
    setSaved(false);
    const endpoint = structural ? "vegg" : guide ? "project" : slug;
    try {
      const response = await sessionFetch(
        (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000") + "/api/" + endpoint + "/handover",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(60000),
          body: JSON.stringify({ slug, address, input, ...shared, session_id: active?.session ?? null }),
        },
      );
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      if (new Uint8Array(await blob.slice(0, 2).arrayBuffer()).join(",") !== "80,75") throw new Error();
      const filename = slug + "-saksunderlag.zip";
      downloadBlob(blob, filename);
      try {
        await saveDocument(blob, filename);
        setSaved(true);
      } catch {
        setError(
          t(
            "Nedlasting startet, men pakken kunne ikke lagres i nettleseren.",
            "Download started, but browser storage is unavailable.",
          ),
        );
      }
    } catch {
      setError(
        t(
          "Pakken kunne ikke lages. Ved utløpt økt må du laste opp vedleggene på nytt.",
          "Could not prepare the package. Re-upload files if your session expired.",
        ),
      );
    } finally {
      setDownloading(false);
    }
  }
  if (busy)
    return (
      <>
        <Topbar stage={5} back={false} title={title} />
        <main className="view">
          <div className="spinner" />
          <h2 role="status">{busy}</h2>
          <p>
            {t(
              "Dette kan ta et par minutter. Ingen forespørsel sendes.",
              "This may take a couple of minutes. No quote request is sent.",
            )}
          </p>
        </main>
      </>
    );
  if (screen === "upload")
    return (
      <DrawingUpload
        hints={lang === "no" ? guide?.documents : undefined}
        onBack={() => changeScreen("details")}
        onContinue={analyse}
      />
    );
  const incomplete = Object.keys(checks).filter((key) => !draft.checklist[key]).length;
  const unavailable =
    active?.architect &&
    (active.architect.meta?.source === "fallback" || active.engineer.meta?.source === "fallback");
  return (
    <>
      <Topbar title={title} stage={5} screen={screen} onBack={active ? () => changeScreen("details") : onBack} />
      <main className="view">
        <div>
          <p className="page-kicker">
            {title} · {address}
          </p>
          <h1 className="page-title mt-2">{t("Få faglig hjelp", "Get professional help")}</h1>
          <p className="mt-3">
            {t("Prisanslag: ", "Estimate: ")}
            <strong>
              <ServicePrice slug={slug} />
            </strong>
            . {t("Omfang og pris avtales før bestilling.", "Scope and price are agreed before ordering.")}
          </p>
        </div>
        {p.bygg.demo && (
          <p role="status" className="bg-amber-50 p-4">
            {t("Demo: Tilbud er bare tilgjengelig for en ekte adresse.", "Demo: Quotes require a real address.")}{" "}
            <a href={"/address?project=" + slug} className="underline">
              {t("Velg adresse", "Choose address")}
            </a>
          </p>
        )}
        {!active ? (
          <>
            {!p.bygg.demo && (
              <p className="text-sm">
                {t(
                  "Svarene dine følger med. Du kan be om tilbud uten tegninger eller KI-gjennomgang.",
                  "Your answers are included. You can request a quote without drawings or an AI review.",
                )}
              </p>
            )}
            {slug === "andre" ? (
              <p className="whitespace-pre-wrap">{details.notes}</p>
            ) : (
              <label className="text-sm font-semibold">
                {t("Tilleggsopplysninger (valgfritt)", "Additional details (optional)")}
                <textarea
                  className="block w-full mt-2 bg-white border rounded-lg p-3 font-normal"
                  maxLength={2000}
                  rows={3}
                  value={details.notes}
                  onChange={(e) => update("notes", e.target.value)}
                  placeholder={t(guide?.prompt ?? "Hva ønsker du hjelp med?", "What would you like help with?")}
                />
              </label>
            )}
            <details>
              <summary className="font-semibold">
                {t("Flere saksopplysninger (valgfritt)", "More project details (optional)")}
              </summary>
              {Object.entries(fields).map(([key, label]) => (
                <label key={key} className="block text-sm mt-4">
                  {label}
                  <input
                    className="w-full block p-3 border mt-1 rounded-lg bg-white"
                    value={details[key] ?? ""}
                    maxLength={2000}
                    onChange={(e) => update(key, e.target.value)}
                  />
                </label>
              ))}
            </details>
            {review && (
              <Button full onClick={() => changeScreen("summary")}>
                {t("Tilbake til gjennomgangen", "Return to review")}
              </Button>
            )}
            <Button full variant="secondary" onClick={() => changeScreen("upload")}>
              {t("Legg til vedlegg eller velg KI-gjennomgang", "Add attachments or choose AI review")}
            </Button>
          </>
        ) : (
          <>
            {unavailable && (
              <p role="alert" className="p-3 bg-amber-50">
                {t(
                  "KI-gjennomgangen er ufullstendig. Prøv igjen eller be om faglig hjelp.",
                  "The AI review is incomplete. Retry or request professional help.",
                )}
              </p>
            )}
            {active.names?.length > 0 && (
              <section>
                <h2 className="font-semibold">{t("Valgte vedlegg", "Selected files")}</h2>
                <ul className="text-sm list-disc pl-5">
                  {active.names.map((name, i) => (
                    <li key={i}>{name}</li>
                  ))}
                </ul>
              </section>
            )}
            {active.architect && (
              <details>
                <summary className="font-semibold">
                  {t("Foreløpig KI-gjennomgang", "Preliminary AI review")}
                </summary>
                <p className="my-3 text-sm">
                  {t(
                    "Ikke faglig verifisert. Ingen godkjenning eller dimensjonering.",
                    "Unverified. No design calculations or approvals.",
                  )}
                </p>
                {active.architect.meta?.source !== "fallback" && (
                  <>
                    <p>{active.architect.summary}</p>
                    <ul className="list-disc pl-5">
                      {active.architect.items.map((x, i) => (
                        <li key={i}>{x.text}</li>
                      ))}
                      {active.architect.anbefalinger.map((x, i) => (
                        <li key={"a" + i}>{x}</li>
                      ))}
                    </ul>
                  </>
                )}
                {active.engineer.meta?.source !== "fallback" && (
                  <>
                    <p className="mt-3">{active.engineer.konklusjon}</p>
                    <ul className="list-disc pl-5">
                      {active.engineer.notater.map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  </>
                )}
              </details>
            )}
            <Button variant="secondary" onClick={() => changeScreen("upload")}>
              {t("Endre vedlegg eller KI-valg", "Change files or AI preferences")}
            </Button>
          </>
        )}
        <details>
          <summary className="font-semibold">
            {t("Dokumentsjekkliste", "Document checklist")} · {incomplete} {t("gjenstår", "outstanding")}
          </summary>
          <p className="mt-3 text-sm">
            {t("Egenkontroll, ikke faglig verifisert.", "Self-reported, not professionally verified.")}
          </p>
          {Object.entries(checks).map(([key, label], i) => (
            <label key={key} className="mt-3 flex gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!draft.checklist[key]}
                onChange={(e) => {
                  setSaved(false);
                  setDraft({ ...draft, checklist: { ...draft.checklist, [key]: e.target.checked } });
                }}
              />
              {t(
                label,
                slug === "vegg" && !structural
                  ? [
                      "Load-bearing and fire safety",
                      "Ventilation, escape routes and use",
                      "Ownership and utilities",
                    ][i]
                  : (checkLabels[slug]?.[i] ?? label),
              )}
            </label>
          ))}
        </details>
        {!p.bygg.demo && (
          <CaseSubmission
            slug={slug}
            address={address}
            sessionId={active?.session}
            data={{ result, property: p, ...shared }}
          />
        )}
        {structural && (
          <details>
            <summary>
              {t("Prinsippskisse, ikke arbeidstegning", "Concept sketch, not a construction drawing")}
            </summary>
            <svg
              viewBox="0 0 500 230"
              role="img"
              aria-label={t("Åpning, ikke i målestokk", "Opening, not to scale")}
            >
              <path d="M35 180V30H465V180H325V80H175V180Z" fill="#cbdad1" />
              <path d="M175 200H325" stroke="currentColor" />
              <text x="250" y="225" textAnchor="middle" fontSize="15">
                {String(input.apning_bredde ?? "?")} m
              </text>
            </svg>
          </details>
        )}
        <Button full variant="secondary" disabled={downloading} onClick={download}>
          {downloading
            ? t("Lager dokumentpakke…", "Preparing document package…")
            : t("Last ned norsk saksunderlag (ZIP)", "Download case file in Norwegian (ZIP)")}
        </Button>
        <p className="text-sm">
          {active?.session
            ? t("Inkluderer vedlegg fra økten.", "Includes attachments from this session.")
            : t("Uten vedlegg.", "No attachments.")}{" "}
          {t("Ingen søknad er sendt.", "No application submitted.")}
        </p>
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        {saved && (
          <p role="status">{t("Pakken er lagret under Mine prosjekter.", "Package saved in My projects.")}</p>
        )}
        <Button full variant="ghost" onClick={onBack}>
          {t("Tilbake til vurderingen", "Back to assessment")}
        </Button>
      </main>
    </>
  );
}
