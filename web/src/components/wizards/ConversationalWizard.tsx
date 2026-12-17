"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useDraftState } from "@/lib/projects";
import { useLang, useT } from "@/lib/i18n/context";
import { sessionFetch } from "@/lib/api/session";
import type { Address } from "@/lib/data/addresses";
import { TILTAK } from "@/lib/data/tiltak";
import type { ChatMessage } from "@/lib/ai/chat";
import type { ChatAttachments } from "@/lib/ai/attachments";
import { ProjectHint } from "./ProjectHint";
import {
  formatAnswer,
  questionGroups,
  validIntakeValue,
  activeFields,
  applyIntakeUpdates,
  missingFields,
  type IntakeAnswers,
  type IntakeField,
  type IntakeUpdate,
  type IntakeValue,
} from "@/lib/ai/intake";
import { ChatAttachmentPicker } from "@/components/ChatAttachmentPicker";
import { Button } from "@/components/ui/Button";
import { Topbar } from "@/components/ui/Topbar";
import { ResultPhases, type Phase } from "./SimpleWizard";

type Draft = {
  mode: "choose" | "chat" | "review" | "manual";
  messages: ChatMessage[];
  answers: IntakeAnswers;
  evidence: Record<string, string>;
  input: string;
  notes: string | null;
  hydrated: boolean;
  greeting: string;
  specialist: "architect" | "engineer";
  assessmentInput: string | null;
};
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function ConversationalWizard({ p, slug, children }: { p: Address; slug: string; children: ReactNode }) {
  const t = useT();
  const { lang } = useLang();
  const router = useRouter();
  const label = (pair: [string, string]) => t(...pair);
  const [draft, setDraft] = useDraftState<Draft>("intake", {
    mode: "choose",
    messages: [],
    answers: {},
    evidence: {},
    input: "",
    notes: null,
    hydrated: false,
    greeting: "",
    specialist: "architect",
    assessmentInput: null,
  });
  const [entry, setEntry] = useDraftState<{
    messages: ChatMessage[];
    notes: string;
    attachments: ChatAttachments | null;
  }>("entryChat", { messages: [], notes: "", attachments: null });
  const [phase, setPhase] = useDraftState<Phase>("phase", { kind: "wizard", step: 0 });
  const [, setBrief] = useDraftState("chatBrief", { notes: "" });
  const [fields, setFields] = useState<IntakeField[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [retryConfig, setRetryConfig] = useState(0);
  const active = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const messages = draft.messages.length ? draft.messages : entry.messages;
  const mode = draft.mode === "choose" ? (entry.messages.length ? "chat" : "review") : draft.mode;
  const groups = questionGroups(slug, fields ?? [], draft.answers);
  const step = phase.kind === "wizard" ? Math.min(phase.step, groups.length - 1) : 0;
  const current = groups[step];
  const last = step === groups.length - 1;
  const specialist = ["vegg", "geolograpport", "brygge"].includes(slug) ? "engineer" : "architect";
  const [, setPreparation] = useDraftState("wallPreparation", { open: false });
  const [roof, setRoof] = useDraftState("roofScope", { scope: "" });
  const [wall, setWall] = useDraftState("wallContext", { home: "", position: "", drawings: "" });
  const collectedNotes = entry.notes
    ? [
        entry.notes,
        ...messages
          .slice(entry.messages.length)
          .filter((m) => m.role === "user")
          .map((m) => m.content),
      ].join("\n\n")
    : messages
        .filter((m) => m.role === "user")
        .map((m) => m.content)
        .join("\n\n");
  const notes = draft.notes ?? collectedNotes.slice(0, 2000);
  const missing = fields ? missingFields(fields, draft.answers) : [];
  const visible = fields ? activeFields(fields, draft.answers) : [];
  const approvedUse = draft.answers.room ?? draft.answers.fra ?? draft.answers.romtype;
  const atLimit =
    messages.length >= 38 || messages.reduce((n, m) => n + m.content.length, 0) + draft.input.length > 30000;
  const project = TILTAK.find((item) => item.slug === slug);
  const title = project ? t(project.name, project.name_en) : t("Prosjekt", "Project");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/api/intake/${slug}`, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (!Array.isArray(result.fields) || !result.fields.length) throw new Error();
        if (!controller.signal.aborted) setFields(result.fields);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            t(
              "Kunne ikke hente spørsmålene. Prøv igjen eller bruk trinnvis skjema.",
              "Could not load the questions. Retry or use the step-by-step form.",
            ),
          );
      });
    return () => controller.abort();
  }, [slug, retryConfig, t]);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (messages.length && mode === "chat") end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, mode]);

  async function send(hydrate = false) {
    if (!fields || busy || attachmentBusy || active.current || (!hydrate && (!draft.input.trim() || atLimit)))
      return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    setConfirmed(false);
    const conversation: ChatMessage[] = hydrate
      ? messages
      : [...messages, { role: "user", content: draft.input.trim() }];
    try {
      const response = await sessionFetch(`${API}/api/ai/intake`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(90000)]),
        body: JSON.stringify({
          slug,
          hydrate: hydrate || !draft.hydrated,
          language: lang,
          specialist,
          answers: draft.answers,
          session_id: entry.attachments?.session_id ?? null,
          messages: conversation.map(({ role, content }) => ({ role, content })),
        }),
      });
      if ([403, 409].includes(response.status))
        throw new Error(
          t(
            "Last opp vedleggene på nytt eller fjern dem for å fortsette.",
            "Upload the attachments again or remove them to continue.",
          ),
        );
      if (response.status === 429)
        throw new Error(
          t(
            "Chatgrensen er nådd. Du kan fortsatt redigere og fullføre skjemaet i oversikten.",
            "The chat limit has been reached. You can still edit and complete the form in the review.",
          ),
        );
      if (!response.ok) throw new Error();
      const answer = await response.json();
      if (typeof answer.reply !== "string" || !answer.reply.trim() || !Array.isArray(answer.updates))
        throw new Error();
      if (controller.signal.aborted) return;
      const updates = answer.updates as IntakeUpdate[];
      const answers = applyIntakeUpdates(fields, draft.answers, updates);
      const evidence = { ...draft.evidence };
      for (const update of updates)
        if (Object.hasOwn(answers, update.key) && answers[update.key] === update.value)
          evidence[update.key] = update.evidence;
      setDraft({
        ...draft,
        mode: "chat",
        hydrated: true,
        answers,
        evidence,
        input: hydrate ? draft.input : "",
        greeting: hydrate ? answer.reply : "",
        messages: hydrate
          ? conversation
          : [...conversation, { role: "assistant", content: answer.reply, specialist }],
      });
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof Error && e.message && !["TypeError", "TimeoutError"].includes(e.name)
            ? e.message
            : t(
                "Chatten er utilgjengelig. Meldingen er beholdt. Prøv igjen eller fullfør i oversikten.",
                "Chat is unavailable. Your message is saved. Retry or complete the review.",
              ),
        );
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  function edit(key: string, value: IntakeValue) {
    setConfirmed(false);
    setDraft((previous) => ({
      ...previous,
      answers: {
        ...previous.answers,
        [key]: value,
        ...(["room", "fra", "romtype"].includes(key) ? { godkjent_bruk_bekreftet: false } : {}),
      },
      evidence: { ...previous.evidence, [key]: "" },
    }));
  }

  async function assess() {
    if (!fields || !confirmed || missing.length || busy || attachmentBusy || draft.input.trim()) return;
    setBusy(true);
    setError("");
    const controller = new AbortController();
    active.current = controller;
    try {
      const response = await sessionFetch(`${API}/api/intake/${slug}/evaluate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
        body: JSON.stringify({
          answers: draft.answers,
          confirmed: true,
          property_id: p.id,
          byggeAar: p.bygg.byggeAar ?? null,
        }),
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (controller.signal.aborted) return;
      setPreparation({ open: false });
      setBrief({ notes: slug === "andre" ? String(draft.answers.beskrivelse ?? "") : notes });
      setDraft((previous) => ({ ...previous, assessmentInput: JSON.stringify(result.input) }));
      setPhase({ kind: "result", result: { ...result, questions: visible } });
      setConfirmed(false);
    } catch {
      if (!controller.signal.aborted)
        setError(
          t(
            "Vurderingen kunne ikke fullføres. Svarene er beholdt. Kontroller obligatoriske felt og prøv igjen.",
            "The assessment could not be completed. Your answers are saved. Check required fields and retry.",
          ),
        );
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  if (phase.kind !== "wizard")
    return (
      <ResultPhases
        p={p}
        slug={slug}
        phase={phase}
        setPhase={setPhase}
        onEdit={() => {
          setConfirmed(false);
          setPhase({ kind: "wizard", step: 0 });
          setDraft({
            ...draft,
            mode:
              "result" in phase && draft.assessmentInput === JSON.stringify(phase.result.input)
                ? "review"
                : "manual",
          });
        }}
      />
    );
  if (mode === "manual")
    return (
      <>
        <div className="p-3 text-sm text-center">
          {t("Tidligere skjema. Svarene dine er beholdt.", "Previous form. Your answers have been retained.")}{" "}
          <button className="underline" onClick={() => switchMode("review")}>
            {t("Gå til nytt skjema (eget utkast)", "Open updated form (separate draft)")}
          </button>
        </div>
        {children}
      </>
    );
  function switchMode(next: "review" | "chat") {
    setConfirmed(false);
    setError("");
    setDraft({ ...draft, mode: next });
    setPhase({ kind: "wizard", step: 0 });
  }
  function changeStep(next: number) {
    setConfirmed(false);
    setPhase({ kind: "wizard", step: next });
  }
  const blocked = busy || attachmentBusy;
  const remaining = missing.filter((field) => current.includes(field));
  return (
    <>
      <Topbar
        stage={3}
        screen={mode + step}
        title={title}
        onBack={() => (step ? changeStep(step - 1) : router.push("/property/" + p.id + "/tiltak"))}
      />
      <main className="view">
        <div>
          <a href={"/property/" + p.id} className="page-kicker underline underline-offset-4">
            {p.street} · {p.city}
          </a>
          <h1 className="page-title mt-2">{title}</h1>
        </div>
        <div
          role="group"
          aria-label={t("Svarmåte", "Answer method")}
          className="grid grid-cols-2 rounded-lg bg-green-100 p-1 gap-1"
        >
          {(["review", "chat"] as const).map((key) => (
            <button
              key={key}
              disabled={blocked}
              aria-pressed={mode === key}
              onClick={() => {
                if (mode !== key) switchMode(key);
              }}
              className="text-sm min-h-11 font-semibold rounded-md aria-pressed:bg-white aria-pressed:shadow-sm"
            >
              {key === "review" ? t("Fyll ut selv", "Answer directly") : t("Spør KI-rådgiver", "Ask AI adviser")}
            </button>
          ))}
        </div>
        {!fields && !error && <p role="status">{t("Henter spørsmål…", "Loading questions…")}</p>}
        {!fields && error && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setError("");
                setRetryConfig((n) => n + 1);
              }}
            >
              {t("Prøv igjen", "Retry")}
            </Button>
            <Button variant="ghost" onClick={() => setDraft({ ...draft, mode: "manual" })}>
              {t("Bruk tidligere skjema", "Use previous form")}
            </Button>
          </div>
        )}
        {mode === "chat" && (
          <section className="panel p-4 space-y-4" aria-label={t("Prosjektsamtale", "Project conversation")}>
            <div
              role="log"
              aria-live="polite"
              aria-label={t("Samtale", "Conversation")}
              className="max-h-96 overflow-y-auto space-y-3"
            >
              {!messages.length && (
                <p className="text-sm bg-green-50 rounded-lg p-3">
                  {t(
                    "Hva ønsker du å gjøre? Ta gjerne med mål, dagens bruk og ønsket løsning. Si «vet ikke» når noe må avklares.",
                    "What would you like to do? Include measurements, current use and your plans. Say ‘I don’t know’ when something needs clarification.",
                  )}
                </p>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg text-sm ${m.role === "user" ? "bg-green-50 ml-4" : "bg-gray-50 mr-4"}`}
                >
                  <p className="font-semibold">
                    {m.role === "user" ? t("Du", "You") : t("KI-rådgiver", "AI adviser")}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                </div>
              ))}
              {draft.greeting && (
                <p className="p-3 bg-gray-50 rounded-lg text-sm whitespace-pre-wrap">{draft.greeting}</p>
              )}
              <div ref={end} />
            </div>
            {!draft.hydrated && messages.length > 0 && (
              <Button full disabled={busy || attachmentBusy || !fields} onClick={() => void send(true)}>
                {t("Fyll skjemaet fra samtalen hittil", "Fill the form from our conversation so far")}
              </Button>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
              className="space-y-3"
            >
              <label className="block text-sm font-semibold" htmlFor="intake-message">
                {t("Dine opplysninger", "Your project details")}
              </label>
              <textarea
                id="intake-message"
                rows={3}
                maxLength={2000}
                disabled={busy}
                value={draft.input}
                onChange={(e) => {
                  setConfirmed(false);
                  setDraft({ ...draft, input: e.target.value });
                }}
                className="w-full border rounded-lg p-3"
              />
              <ChatAttachmentPicker
                value={entry.attachments}
                disabled={busy}
                onBusy={setAttachmentBusy}
                onChange={(attachments) => setEntry((previous) => ({ ...previous, attachments }))}
              />
              <Button type="submit" disabled={!fields || busy || attachmentBusy || atLimit || !draft.input.trim()}>
                {busy ? t("AI fyller ut …", "AI is filling the form …") : t("Send melding", "Send message")}
              </Button>
              {busy && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    active.current?.abort();
                    active.current = null;
                    setBusy(false);
                  }}
                >
                  {t("Avbryt", "Cancel")}
                </Button>
              )}
            </form>
            <p className="text-xs text-gray-500">
              {t(
                "Samtalen og utkastet lagres i denne nettleseren. Meldinger og vedlegg sendes til AI når du ber om svar. Unngå sensitive personopplysninger.",
                "The conversation and draft are saved in this browser. Messages and attachments are sent to AI when you request a response. Avoid sensitive personal information.",
              )}
            </p>
            {atLimit && (
              <p role="status" className="text-sm">
                {t(
                  "Samtalen er full. Du kan fullføre svarene i oversikten.",
                  "This conversation is full. Complete any remaining answers in the review.",
                )}
              </p>
            )}
            {fields && (
              <p role="status" className="text-sm text-green-800">
                {Object.keys(draft.answers).filter((k) => visible.some((f) => f.key === k && !f.manual)).length}{" "}
                {t("svar i utkastet", "answers in the draft")}.{" "}
                {missing.length
                  ? `${missing.length} ${t("obligatoriske felt gjenstår", "required fields remain")}.`
                  : t("Du kan kontrollere oversikten nå.", "You can review the form now.")}
              </p>
            )}
          </section>
        )}

        {mode === "chat" && (
          <Button full disabled={!fields || blocked} onClick={() => switchMode("review")}>
            {t("Kontroller svarene", "Review answers")}
          </Button>
        )}
        {mode === "review" && fields && (
          <>
            {step > 0 && (
              <details className="text-sm">
                <summary className="font-semibold">
                  {t("Kontroller tidligere svar", "Review previous answers")}
                </summary>
                {groups[0].map((field) => (
                  <p key={field.key} className="mt-2">
                    {label(field.label)}: <strong>{formatAnswer(field, draft.answers[field.key], lang)}</strong>
                  </p>
                ))}
              </details>
            )}
            {groups.length > 1 && (
              <h2 className="text-lg font-semibold">
                {step + 1} / {groups.length} ·{" "}
                {step === 0
                  ? t("Prosjektet", "The project")
                  : slug === "kjeller"
                    ? t("Mål hvis du har dem", "Measurements if available")
                    : t("Bygg og plassering", "Building and site")}
              </h2>
            )}
            <ProjectHint slug={slug} type={draft.answers.type} />
            <section className="panel p-4 sm:p-6 space-y-5">
              <p className="text-xs text-gray-500">
                {t(
                  "* Må besvares. La valgfrie felt stå tomme hvis du er usikker.",
                  "* Required. Leave optional fields blank when unsure.",
                )}
              </p>
              {slug === "vegg" && (
                <label className="block text-sm font-semibold">
                  {t("Boligtype", "Home type")}
                  <select
                    className="block w-full mt-2 p-3 border rounded-lg font-normal"
                    disabled={blocked}
                    value={wall.home}
                    onChange={(e) => {
                      setConfirmed(false);
                      setWall({ ...wall, home: e.target.value });
                    }}
                  >
                    <option value="">{t("Ikke oppgitt", "Not specified")}</option>
                    <option value="house">{t("Hus", "House")}</option>
                    <option value="apartment">{t("Leilighet", "Apartment")}</option>
                    <option value="other">{t("Annet", "Other")}</option>
                  </select>
                </label>
              )}
              {slug === "tak" && (
                <fieldset>
                  <legend className="text-sm font-semibold mb-2">
                    {t("Gjelder det taket eller loftet?", "Roof work or an attic conversion?")}
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(["roof", "attic"] as const).map((scope) => (
                      <button
                        key={scope}
                        disabled={blocked}
                        className="p-3 rounded-md border aria-pressed:bg-green-100"
                        aria-pressed={
                          draft.answers.type === "bygge_loft"
                            ? scope === "attic"
                            : scope === "roof" && (!!draft.answers.type || roof.scope === "roof")
                        }
                        onClick={() => {
                          setRoof({ scope });
                          edit(
                            "type",
                            scope === "attic"
                              ? "bygge_loft"
                              : draft.answers.type === "bygge_loft"
                                ? null
                                : (draft.answers.type ?? null),
                          );
                        }}
                      >
                        {scope === "roof" ? t("Tak", "Roof") : t("Loft", "Attic")}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {current
                .filter(
                  (field) =>
                    slug !== "tak" ||
                    field.key !== "type" ||
                    (draft.answers.type !== "bygge_loft" && (!!draft.answers.type || roof.scope === "roof")),
                )
                .map((field) => (
                  <IntakeControl
                    key={field.key}
                    field={
                      slug === "tak" && field.key === "type"
                        ? { ...field, choices: field.choices.filter((c) => c.value !== "bygge_loft") }
                        : field
                    }
                    value={draft.answers[field.key] ?? null}
                    evidence={draft.evidence[field.key]}
                    disabled={
                      blocked || (field.manual && (typeof approvedUse !== "string" || approvedUse === "usikker"))
                    }
                    onChange={(value) => edit(field.key, value)}
                  />
                ))}
              {slug === "vegg" && (
                <>
                  <label className="block text-sm font-semibold">
                    {t("Hvilke rom er veggen mellom?", "Which rooms does the wall separate?")}
                    <input
                      className="block w-full mt-2 p-3 border rounded-lg font-normal"
                      placeholder={t("For eksempel kjøkken og stue", "For example, kitchen and living room")}
                      maxLength={180}
                      disabled={blocked}
                      value={wall.position}
                      onChange={(e) => {
                        setConfirmed(false);
                        setWall({ ...wall, position: e.target.value });
                      }}
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    {t("Har du tegninger?", "Do you have drawings?")}
                    <select
                      className="block w-full mt-2 p-3 border rounded-lg font-normal"
                      disabled={blocked}
                      value={wall.drawings}
                      onChange={(e) => {
                        setConfirmed(false);
                        setWall({ ...wall, drawings: e.target.value });
                      }}
                    >
                      <option value="">{t("Usikker", "Unsure")}</option>
                      <option value="yes">{t("Ja", "Yes")}</option>
                      <option value="no">{t("Nei", "No")}</option>
                    </select>
                  </label>
                </>
              )}
              {slug === "fasade" && (
                <div>
                  <h2 className="font-semibold text-sm">
                    {t("Bilder før og etter (valgfritt)", "Before and proposed after photos (optional)")}
                  </h2>
                  <p className="text-sm my-2">
                    {t(
                      "Bruk filnavn med «før» og «etter». Bildene brukes ikke i regelsjekken.",
                      "Label filenames ‘before’ and ‘after’. Photos are not used by the rule check.",
                    )}
                  </p>
                  <ChatAttachmentPicker
                    value={entry.attachments}
                    disabled={busy}
                    onBusy={setAttachmentBusy}
                    onChange={(attachments) => setEntry({ ...entry, attachments })}
                  />
                </div>
              )}
              {last && slug !== "andre" && (messages.length > 0 || notes) && (
                <label className="block text-sm font-semibold">
                  {t("Beskrivelse fra samtalen", "Description from chat")}
                  <textarea
                    className="w-full border rounded-lg p-3 mt-2 font-normal"
                    rows={3}
                    maxLength={2000}
                    value={notes}
                    disabled={busy}
                    onChange={(e) => {
                      setConfirmed(false);
                      setDraft({ ...draft, notes: e.target.value });
                    }}
                  />
                </label>
              )}
              {last && collectedNotes.length > 2000 && draft.notes === null && slug !== "andre" && (
                <p role="alert">
                  {t(
                    "Beskrivelsen er forkortet. Kontroller innholdet.",
                    "Description shortened. Please check the contents.",
                  )}
                </p>
              )}
              {remaining.length > 0 && (
                <p role="status" className="text-sm text-amber-900">
                  {t("Gjenstår: ", "Still needed: ")}
                  {remaining.map((f) => label(f.label)).join(" · ")}
                </p>
              )}
              {last ? (
                <>
                  {draft.input.trim() && (
                    <p role="alert" className="text-sm text-amber-800">
                      {t("Send eller fjern usendt melding i samtalen.", "Send or clear your unsent chat message.")}
                    </p>
                  )}
                  <label className="flex gap-3 text-sm items-start">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      disabled={blocked}
                      onChange={(e) => setConfirmed(e.target.checked)}
                    />
                    {t(
                      "Jeg har kontrollert svarene og ønsker en foreløpig vurdering.",
                      "I checked my answers and want a preliminary assessment.",
                    )}
                  </label>
                  <Button
                    full
                    disabled={!confirmed || missing.length > 0 || blocked || Boolean(draft.input.trim())}
                    onClick={() => void assess()}
                  >
                    {busy ? t("Vurderer …", "Assessing …") : t("Se gratis vurdering", "View free assessment")}
                  </Button>
                </>
              ) : (
                <Button full disabled={blocked || remaining.length > 0} onClick={() => changeStep(step + 1)}>
                  {t("Neste", "Next")}
                </Button>
              )}
              {step > 0 && (
                <Button full variant="ghost" disabled={blocked} onClick={() => changeStep(step - 1)}>
                  {t("Tilbake", "Back")}
                </Button>
              )}
            </section>
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <p className="text-xs text-gray-500">
          {t(
            "Utkast lagres i denne nettleseren. Ingen søknad sendes.",
            "Drafts are stored in this browser. No application is sent.",
          )}{" "}
          <a className="underline" href="/personvern" target="_blank">
            {t("Personvern", "Privacy")}
          </a>
        </p>
      </main>
    </>
  );
}

function IntakeControl({
  field,
  value,
  evidence,
  disabled,
  onChange,
}: {
  field: IntakeField;
  value: IntakeValue;
  evidence?: string;
  disabled: boolean;
  onChange: (value: IntakeValue) => void;
}) {
  const t = useT();
  const label = t(...field.label);
  const id = `intake-${field.key}`;
  const className = "block w-full border rounded-lg p-3 mt-2 font-normal bg-white";
  const unknown = field.nullable ? t("Ikke oppgitt", "Not provided") : t("Velg svar", "Select answer");
  if (field.manual)
    return (
      <label className="flex gap-3 text-sm">
        <input
          type="checkbox"
          checked={value === true}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        {label}
      </label>
    );
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {field.unit && ` (${field.unit})`}
        {!field.nullable && " *"}
      </label>
      {field.choices.length ? (
        <select
          id={id}
          disabled={disabled}
          className={className}
          value={value == null ? "" : String(value)}
          onChange={(e) => onChange(e.target.value || null)}
        >
          <option value="">{unknown}</option>
          {field.choices.map((c) => (
            <option key={c.value} value={c.value}>
              {t(...c.label)}
            </option>
          ))}
        </select>
      ) : field.type === "boolean" ? (
        <select
          id={id}
          disabled={disabled}
          className={className}
          value={value == null ? "" : String(value)}
          onChange={(e) => onChange(e.target.value === "" ? null : e.target.value === "true")}
        >
          <option value="">{unknown}</option>
          <option value="true">{t("Ja", "Yes")}</option>
          <option value="false">{t("Nei", "No")}</option>
        </select>
      ) : ["number", "integer"].includes(field.type) ? (
        <input
          id={id}
          disabled={disabled}
          type="number"
          className={className}
          step={field.type === "integer" ? 1 : "any"}
          min={field.min ?? undefined}
          max={field.max ?? undefined}
          placeholder={field.nullable ? unknown : field.unit}
          value={typeof value === "number" ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        />
      ) : (
        <textarea
          id={id}
          rows={3}
          disabled={disabled}
          className={className}
          maxLength={field.maxLength}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value || null)}
        />
      )}
      {value != null && !validIntakeValue(field, value) && (
        <p role="alert" className="text-sm text-red-700">
          {t("Kontroller verdien.", "Check this value.")}{" "}
          {field.min !== null && (field.exclusiveMin ? "> " : "≥ ") + field.min}{" "}
          {field.max !== null && "≤ " + field.max}{" "}
          {field.type === "string" &&
            field.minLength > 1 &&
            t("Minst " + field.minLength + " tegn", "At least " + field.minLength + " characters")}
        </p>
      )}
      {evidence && (
        <p className="text-xs text-gray-500 mt-1 break-words">
          {t("Fra din melding:", "From your message:")} «{evidence}»
        </p>
      )}
    </div>
  );
}
