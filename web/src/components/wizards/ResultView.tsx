"use client";
import { Download, Printer, ArrowRight, Pencil } from "lucide-react";
import type { TiltakResult } from "@/lib/api/evaluate";
import type { Address } from "@/lib/data/addresses";
import { formatAnswer, type IntakeAnswers } from "@/lib/ai/intake";
import { englishDecision, englishFinding } from "@/lib/data/assessment";
import { TILTAK } from "@/lib/data/tiltak";
import { downloadBlob } from "@/lib/documents";
import { useDraftState } from "@/lib/projects";
import { useLang, useT } from "@/lib/i18n/context";
import { ServicePrice } from "@/components/ServicePrice";
import { Button } from "@/components/ui/Button";
import { Topbar } from "@/components/ui/Topbar";

interface Props {
  r: TiltakResult;
  slug: string;
  property: Address;
  onRestart: () => void;
  onRetry: () => void;
  onEdit: () => void;
  onPrepareProfessional: () => void;
}

export function ResultView({ r, slug, property, onRestart, onRetry, onEdit, onPrepareProfessional }: Props) {
  const t = useT();
  const { lang } = useLang();
  const [wall] = useDraftState("wallContext", { home: "", position: "", drawings: "" });
  const outcome = r.outcome ?? "clarify";
  const input = r.input as IntakeAnswers;
  const project = TILTAK.find((item) => item.slug === slug);
  const title = project ? t(project.name, project.name_en) : t("Prosjekt", "Project");
  const exempt = outcome === "exempt";
  const structural = slug === "vegg" && input.baerende !== "nei";
  const warning = r.findings
    .filter((f) => f.type !== "ok")
    .sort((a, b) => Number(b.type === "fail") - Number(a.type === "fail"));
  const checks = warning.map((f) => t(f.t, englishFinding(f.t)));
  const advice: Record<string, string> = {
    vegg: structural
      ? "Do not start demolition. A structural engineer must check load paths, supports, materials and temporary bracing. No beam has been sized."
      : "Confirm the wall is non-load-bearing and not a fire or sound separation before work begins.",
    kjeller:
      "Check the approved use, ceiling height, daylight, escape routes, moisture, ventilation and radon. Clarify whether a separate dwelling is involved.",
    bruksendring:
      "Compare approved and intended use with the latest drawings. Check plans, heritage, structural changes and any new dwelling.",
    boenhet:
      "Check the approved use, facilities, entrance and internal connection. Review fire separation, noise, access, parking and local plans separately.",
    garasje:
      "Check site coverage, boundaries, distances, height, underground services and use against the local plan.",
    anneks:
      "Confirm overnight use, basement, height, clearances, utilities and site coverage against the local plan.",
    fasade:
      "Check the appearance, heritage status and local plan. For a terrace, verify height, depth, railings, roof and boundary distance.",
    tilbygg:
      "Check the footprint, height, intended use, setbacks, site coverage and any structural changes against the approved plans.",
    tak: "Check roof shape, materials, loading, insulation and heritage status. For an attic, verify approved use and escape routes.",
    levegg: "Check height, length, distance to the boundary, sight lines and the municipal plan.",
    geolograpport:
      "Clarify site conditions, risks and municipal documentation requirements with a specialist before ordering a report.",
    brygge:
      "Contact the municipality about the shoreline plan, ownership, any exceptions and permits before proceeding.",
    andre: "Gather a description, measurements and drawings for a case-specific review.",
  };
  const decision = t(r.statusText, englishDecision(r.statusText, !!r.ansvarsrett));
  const next = t(
    r.statusDesc,
    (advice[slug] ?? "Check approved drawings and local requirements with a qualified adviser.") +
      (exempt && ["garasje", "tilbygg", "anneks"].includes(slug)
        ? " Check post-completion notification requirements with the municipality."
        : ""),
  );
  const disclaimer = t(
    "Foreløpig vurdering basert på dine svar. Ingen godkjenning eller innsending til kommunen.",
    "Preliminary assessment based on your answers. No approval or municipal submission.",
  );
  const rows = (r.questions ?? []).map((field) => ({
    label: t(...field.label),
    value: formatAnswer(field, input[field.key], lang),
    missing:
      input[field.key] == null ||
      ["usikker", "unknown"].includes(String(input[field.key])) ||
      (field.manual && !input[field.key]),
  }));
  if (slug === "vegg" && wall.home)
    rows.unshift({
      label: t("Boligtype", "Home type"),
      value:
        wall.home === "house"
          ? t("Hus", "House")
          : wall.home === "apartment"
            ? t("Leilighet", "Apartment")
            : t("Annet", "Other"),
      missing: false,
    });
  if (slug === "vegg" && wall.position)
    rows.push({ label: t("Plassering", "Location"), value: wall.position, missing: false });
  if (slug === "vegg" && wall.drawings)
    rows.push({
      label: t("Tegninger", "Drawings"),
      value: wall.drawings === "yes" ? t("Ja", "Yes") : t("Nei", "No"),
      missing: wall.drawings === "no",
    });
  const missing = rows.filter((row) => row.missing).map((row) => row.label);
  const address = (property.bygg.demo ? "DEMO · " : "") + property.street + ", " + property.city;
  const details = [
    r.statusText,
    r.statusDesc,
    ...r.findings.map((f) => f.t + ": " + f.d + " (" + f.ref + ")"),
    ...r.lempninger.map((l) => l.regel + ": " + l.tekst),
  ];
  const download = () => {
    const lines = [
      "Søknadsklar · " + title,
      address,
      disclaimer,
      "",
      decision,
      next,
      ...checks,
      "",
      ...rows.map((row) => row.label + ": " + row.value),
      "",
      t("Regelgrunnlag", "Original findings (Norwegian)"),
      ...details,
      "",
      "post@soknadsklar.no",
    ];
    downloadBlob(
      new Blob([lines.join("\r\n")], { type: "text/plain;charset=utf-8" }),
      "soknadsklar-" + slug + ".txt",
    );
  };
  if (r.availability === "unavailable")
    return (
      <>
        <Topbar title={t("Kunne ikke sjekke prosjektet", "Unable to check project")} onBack={onEdit} />
        <main className="view">
          <div role="alert" className="panel p-6">
            <h1 className="text-xl font-semibold">
              {t("Regeltjenesten svarte ikke", "The assessment service did not respond")}
            </h1>
            <p className="mt-3">
              {t(
                "Ingen vurdering er utført. Svarene dine er beholdt. Prøv igjen om litt.",
                "No assessment was performed. Your answers have been kept. Please try again shortly.",
              )}
            </p>
          </div>
          <Button full onClick={onRetry}>
            {t("Prøv igjen", "Retry")}
          </Button>
          <Button full variant="ghost" onClick={onEdit}>
            {t("Se eller endre svar", "Review or edit answers")}
          </Button>
        </main>
      </>
    );

  return (
    <>
      <Topbar stage={4} title={t("Vurdering", "Assessment")} onBack={onEdit} />
      <main className="view assessment">
        <div>
          <p className="page-kicker">
            {title} · {address}
          </p>
          <h1 className="page-title mt-3">{decision}</h1>
          <p className="mt-3 text-sm text-gray-600">{disclaimer}</p>
        </div>
        <section
          className={
            "border-l-4 p-4 " + (exempt ? "bg-green-100 border-green-500" : "bg-amber-50 border-amber-500")
          }
        >
          <h2 className="font-bold">{t("Neste steg", "Next step")}</h2>
          <p className="mt-1">{next}</p>
          {warning.length > 0 && (
            <p className="mt-3 text-sm font-semibold">
              {t("Kontrollpunkter: ", "Items to check: ")}
              {warning.length}
              {lang === "en" &&
                r.findings.some((f) => f.type === "fail") &&
                " · Resolve flagged issues before starting work."}
            </p>
          )}
          <ul className="text-sm list-disc pl-5">
            {checks.slice(0, 3).map((check, i) => (
              <li key={i}>{check}</li>
            ))}
          </ul>
          {checks.length > 3 && (
            <details className="mt-2 text-sm">
              <summary>
                {t("Flere punkter", "More checks")} ({checks.length - 3})
              </summary>
              <ul className="list-disc pl-5">
                {checks.slice(3).map((check, i) => (
                  <li key={i}>{check}</li>
                ))}
              </ul>
            </details>
          )}
          {missing.length > 0 && (
            <p className="mt-2 text-sm">
              {t("Mangler eller må bekreftes: ", "Missing or unconfirmed: ")}
              {missing.join(" · ")}
            </p>
          )}
        </section>
        <div className="flex flex-wrap gap-2 print:hidden">
          {!exempt && (
            <Button onClick={onPrepareProfessional}>
              {property.bygg.demo
                ? t("Se eksempel på saksunderlag", "Preview case file")
                : slug === "geolograpport"
                  ? t("Be om faglig hjelp", "Request specialist help")
                  : t("Få hjelp og tilbud", "Get help and a quote")}
              <ArrowRight size={17} />
            </Button>
          )}
          <Button variant={exempt ? "primary" : "secondary"} onClick={download}>
            <Download size={17} />
            {t("Last ned vurdering", "Download assessment")}
          </Button>
          <button
            title={t("Skriv ut / lagre PDF", "Print / save PDF")}
            aria-label={t("Skriv ut / lagre PDF", "Print / save PDF")}
            onClick={() => window.print()}
            className="p-3"
          >
            <Printer size={19} />
          </button>
        </div>
        {rows.length > 0 && (
          <section>
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">{t("Dine svar", "Your answers")}</h2>
              <button onClick={onEdit} className="text-link inline-flex gap-2 items-center print:hidden">
                <Pencil size={15} />
                {t("Endre", "Edit")}
              </button>
            </div>
            <dl className="text-sm mt-2">
              {rows.map(({ label, value }) => (
                <div className="grid grid-cols-2 border-b border-gray-200 py-2 gap-2" key={label}>
                  <dt>{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <details className="text-sm">
          <summary className="font-semibold">
            {t("Regelsjekk og henvisninger", "Original findings and references (Norwegian)")}
          </summary>
          <div lang="nb" className="space-y-3 mt-4">
            {details.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </details>
        <div className="hidden print:block" lang="nb">
          {details.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        <section className="border-t border-gray-200 pt-5 print:hidden">
          <h2 className="font-semibold">{t("Valgfri faglig hjelp", "Optional professional support")}</h2>
          <p className="text-sm my-3">
            {t("Prisanslag: ", "Estimate: ")}
            <strong>
              <ServicePrice slug={slug} />
            </strong>
            .{" "}
            {t(
              "Forespørselen er gratis. Endelig omfang og pris avtales før bestilling.",
              "The enquiry is free. Final scope and fees are agreed before ordering.",
            )}
          </p>
          {exempt && (
            <Button variant="secondary" onClick={onPrepareProfessional}>
              {property.bygg.demo
                ? t("Se eksempel på saksunderlag", "Preview case file")
                : t("Be om hjelp", "Request help")}
            </Button>
          )}
        </section>
        <details className="print:hidden">
          <summary className="font-semibold">{t("Videre prosess", "What happens next")}</summary>
          <Timeline outcome={outcome} />
        </details>
        {!rows.length && (
          <Button variant="secondary" onClick={onEdit}>
            {t("Endre svar", "Edit answers")}
          </Button>
        )}
        <Button variant="ghost" onClick={onRestart}>
          {t("Velg et annet prosjekt", "Choose another project")}
        </Button>
      </main>
    </>
  );
}

function Timeline({ outcome }: { outcome: "exempt" | "professional" | "clarify" | "application" }) {
  const tr = useT();
  const paths = {
    exempt: [
      [tr("Regelsjekk fullført", "Rule check complete"), tr("Basert på svarene dine", "Based on your answers")],
      [
        tr("Kontroller plan og plassering", "Verify plan and placement"),
        tr("Dokumenter at alle vilkår er oppfylt", "Document that every condition is met"),
      ],
      [
        tr("Utfør og dokumenter tiltaket", "Build and document the work"),
        tr("Meld fra til kommunen etterpå når det kreves", "Notify the municipality afterward when required"),
      ],
    ],
    professional: [
      [
        tr("Regelsjekk fullført", "Rule check complete"),
        tr("Saken trenger faglig prosjektering", "The case needs professional design"),
      ],
      [
        tr("Engasjer riktig fagperson", "Engage the right professional"),
        tr("Avklar ansvar, tegninger og teknisk løsning", "Clarify responsibility, drawings and technical design"),
      ],
      [
        tr("Avklar søknadsstrategi", "Clarify the application strategy"),
        tr(
          "Ansvarlig søker vurderer dokumenter og videre prosess",
          "The responsible applicant assesses documents and process",
        ),
      ],
    ],
    clarify: [
      [
        tr("Foreløpig regelsjekk fullført", "Preliminary rule check complete"),
        tr("Ett eller flere forhold mangler", "One or more facts are missing"),
      ],
      [
        tr("Hent dokumentasjon", "Collect documentation"),
        tr(
          "Plan, godkjente tegninger, mål eller faglig vurdering",
          "Plan, approved drawings, measurements or professional review",
        ),
      ],
      [
        tr("Be om konkret avklaring", "Request a case-specific clarification"),
        tr(
          "Kontakt kommunen eller relevant fagperson før bestilling",
          "Contact the municipality or a relevant professional before ordering",
        ),
      ],
    ],
    application: [
      [
        tr("Regelsjekk fullført", "Rule check complete"),
        tr("Søknadsbehov er identifisert", "The application need is identified"),
      ],
      [
        tr("Fullfør søknadsgrunnlaget", "Complete the application documents"),
        tr("Tegninger, planstatus og teknisk dokumentasjon", "Drawings, plan status and technical documentation"),
      ],
      [
        tr("Varsle naboer når det kreves", "Notify neighbors when required"),
        tr("Kontroller unntak og merknader i den konkrete saken", "Check exemptions and comments for this case"),
      ],
      [
        tr("Send til kommunen", "Submit to the municipality"),
        tr(
          "Vent på tillatelse før søknadspliktig arbeid starter",
          "Wait for permission before application work starts",
        ),
      ],
    ],
  } as const;
  const steps = paths[outcome].map(([title, description], index) => ({
    t: title,
    d: description,
    state: index === 0 ? ("done" as const) : index === 1 ? ("current" as const) : ("todo" as const),
  }));

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5">
      {steps.map((s, i) => (
        <div key={i} className="flex gap-3 relative">
          {i < steps.length - 1 && (
            <span
              className="absolute left-[13px] top-7 bottom-0 w-0.5"
              style={{
                background: s.state === "done" ? "var(--color-green-300)" : "var(--color-gray-200)",
              }}
            />
          )}
          <div
            className={`w-7 h-7 rounded-full grid place-items-center shrink-0 text-xs font-bold relative z-10 ${
              s.state === "done"
                ? "bg-green-500 text-white"
                : s.state === "current"
                  ? "bg-gray-800 text-white"
                  : "bg-green-50 text-green-500"
            }`}
          >
            {s.state === "done" ? (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m5 13 4 4L19 7" />
              </svg>
            ) : (
              i + 1
            )}
          </div>
          <div className="flex-1 pb-3">
            <div className="font-semibold text-sm">{s.t}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.d}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
