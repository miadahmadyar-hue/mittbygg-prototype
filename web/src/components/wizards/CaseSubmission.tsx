"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useT } from "@/lib/i18n/context";
import { sessionFetch } from "@/lib/api/session";
import { Button } from "@/components/ui/Button";
import { useDraftState } from "@/lib/projects";
import { downloadBlob } from "@/lib/documents";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
export function CaseSubmission({
  slug,
  address,
  data,
  sessionId,
}: {
  slug: string;
  address: string;
  data: Record<string, unknown>;
  sessionId?: string | null;
}) {
  const t = useT();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [savedReceipt, setSavedReceipt] = useDraftState("caseReceipt", { caseId: "", fingerprint: "" });
  const fingerprint = JSON.stringify({ slug, address, data, sessionId });
  const receipt = savedReceipt.fingerprint === fingerprint ? savedReceipt.caseId : "";
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/api/cases/availability`, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
      cache: "no-store",
    })
      .then(async (r) => {
        const ready = r.ok && (await r.json()).available === true;
        if (!controller.signal.aborted) setAvailable(ready);
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvailable(false);
      });
    return () => controller.abort();
  }, [attempt]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || receipt || !available) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const payload = {
        slug,
        address,
        data,
        contact: {
          name: String(fields.get("name") ?? "").trim(),
          email: String(fields.get("email") ?? "").trim(),
          phone: String(fields.get("phone") ?? "").trim(),
        },
        consent: fields.get("consent") === "on",
      };
      const hash = Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(JSON.stringify({ ...payload, sessionId })),
          ),
        ),
      )
        .map((v) => v.toString(16).padStart(2, "0"))
        .join("");
      const key = `case-request:${hash}`;
      const requestId = sessionStorage.getItem(key) ?? crypto.randomUUID();
      sessionStorage.setItem(key, requestId);
      const response = await sessionFetch(`${API}/api/cases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, request_id: requestId, session_id: sessionId ?? null }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) {
        if ([401, 403].includes(response.status))
          throw new Error(
            t(
              "Økten er utløpt. Last opp vedleggene på nytt før du sender.",
              "Session expired. Please upload your files again.",
            ),
          );
        if (response.status === 409)
          throw new Error(
            t(
              "Vedlegg eller tidligere forespørsel må kontrolleres. Last opp vedlegg på nytt. Har du allerede fått saksnummer, kontakt oss med det før du sender igjen.",
              "Check attachments and any previous receipt. Contact us with your reference before resubmitting.",
            ),
          );
        if (response.status === 503)
          throw new Error(
            t(
              "Saksmottak er ikke tilgjengelig. Ingen mottaksbekreftelse er gitt. Prøv igjen senere.",
              "The service is unavailable. Receipt not confirmed. Retry later.",
            ),
          );
        throw new Error(
          t(
            "Vi kunne ikke bekrefte mottak. Kontroller feltene og prøv igjen med de samme opplysningene.",
            "Receipt could not be confirmed. Check the fields and retry with the same details.",
          ),
        );
      }
      const result = await response.json();
      if (typeof result.case_id !== "string" || !result.case_id) throw new Error();
      setSavedReceipt({ caseId: result.case_id, fingerprint });
    } catch (e) {
      setError(
        e instanceof Error && e.name === "Error" && e.message
          ? e.message
          : t(
              "Mottak ikke bekreftet. Prøv igjen med samme opplysninger.",
              "Receipt not confirmed. Retry with the same details.",
            ),
      );
    } finally {
      setBusy(false);
    }
  }

  const confirmation = t(
    "Forespørselen er mottatt. Vi tar kontakt om saken. Ingen betaling eller innsending til kommunen.",
    "Request received. We will contact you about the project. No payment or submission to the municipality.",
  );
  return (
    <section className="panel p-5 border-green-300 space-y-3">
      <h2 className="font-semibold text-lg">
        {t("Be om et uforpliktende tilbud", "Request a no-obligation quote")}
      </h2>
      {receipt ? (
        <div role="status" className="space-y-3">
          <p>{confirmation}</p>
          <strong>
            {t("Saksnummer: ", "Reference: ")}
            {receipt}
          </strong>
          <Button
            full
            variant="secondary"
            onClick={() =>
              downloadBlob(
                new Blob([["Søknadsklar", receipt, address, confirmation, "post@soknadsklar.no"].join("\n")], {
                  type: "text/plain;charset=utf-8",
                }),
                receipt + ".txt",
              )
            }
          >
            {t("Last ned kvittering", "Download receipt")}
          </Button>
        </div>
      ) : (
        <>
          {savedReceipt.caseId && (
            <p className="text-amber-900">
              {t(
                "Tidligere sak endret. Oppgi saksnummer ved oppfølging: ",
                "Previous request changed. For updates, contact us with reference: ",
              )}
              {savedReceipt.caseId} · post@soknadsklar.no
            </p>
          )}
          <p className="text-sm">
            {t(
              "Vi mottar svarene dine, kontaktinformasjon og eventuelle KI-vurderinger. Forespørselen er gratis. Ingen bestilling eller innsending til kommunen.",
              "We receive your answers, contact details and any AI reviews. This free enquiry does not place an order or send anything to the municipality.",
            )}
          </p>
          <p className="text-sm font-semibold">
            {sessionId
              ? t("Valgte vedlegg følger med.", "Selected attachments included.")
              : t("Ingen vedlegg følger med.", "No attachments included.")}
          </p>
          {available === null ? (
            <p role="status">{t("Kontrollerer saksmottak…", "Checking availability…")}</p>
          ) : !available ? (
            <div>
              <p role="status">
                {t(
                  "Saksmottaket er utilgjengelig. Prøv igjen eller kontakt oss: ",
                  "Quote requests are unavailable. Retry or contact us at ",
                )}
                <a href="mailto:post@soknadsklar.no" className="underline">
                  post@soknadsklar.no
                </a>
              </p>
              <Button
                variant="secondary"
                className="mt-3"
                onClick={() => {
                  setAvailable(null);
                  setAttempt(attempt + 1);
                }}
              >
                {t("Prøv igjen", "Retry")}
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-3">
              <label>
                {t("Navn", "Name")}
                <input
                  className="block border rounded-lg p-3 w-full"
                  name="name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={120}
                  required
                  disabled={busy}
                />
              </label>
              <label>
                {t("E-post", "Email")}
                <input
                  className="block border rounded-lg p-3 w-full"
                  name="email"
                  autoComplete="email"
                  type="email"
                  maxLength={254}
                  required
                  disabled={busy}
                />
              </label>
              <label>
                {t("Telefon", "Phone")}
                <input
                  className="block border rounded-lg p-3 w-full"
                  name="phone"
                  autoComplete="tel"
                  type="tel"
                  minLength={5}
                  maxLength={40}
                  required
                  disabled={busy}
                />
              </label>

              <label className="flex gap-3 text-sm">
                <input type="checkbox" name="consent" required disabled={busy} />
                <span>
                  {t(
                    "Jeg ber Søknadsklar lagre og gjennomgå opplysninger og vedlegg og kontakte meg om saken.",
                    "I ask Søknadsklar to store and review my information and attachments and contact me about this request.",
                  )}
                </span>
              </label>
              <p className="text-sm">
                <a href="/personvern" target="_blank" className="underline">
                  {t("Personvern", "Privacy")}
                </a>{" "}
                ·{" "}
                <a href="/vilkar" target="_blank" className="underline">
                  {t("Vilkår", "Terms")}
                </a>
              </p>
              <Button type="submit" full disabled={busy}>
                {busy ? t("Sender…", "Sending…") : t("Send tilbudsforespørsel", "Send quote request")}
              </Button>
            </form>
          )}
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
