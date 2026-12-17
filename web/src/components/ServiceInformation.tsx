"use client";
import Link from "next/link";
import { Topbar } from "./ui/Topbar";
import { useT } from "@/lib/i18n/context";

export function ServiceInformation({ privacy }: { privacy: boolean }) {
  const t = useT();
  const title = privacy ? t("Personvern og lagring", "Privacy and storage") : t("Vilkår for bruk", "Terms of use");
  const sections = privacy
    ? [
        [
          t("Når du bruker tjenesten", "Using the service"),
          t(
            "Adressesøk sendes via tjenesten til Kartverket. Opplysningene dine brukes for å finne eiendommen, utføre regelsjekken og vise vurderingen. En teknisk økt gir tilgang til tjenesten uten å bekrefte identiteten din.",
            "Address queries go through the service to Kartverket. Your information is used to find the property, run the rules check and show your assessment. A technical session enables access without verifying your identity.",
          ),
        ],
        [
          t("På enheten din", "On your device"),
          t(
            "Språk, adresser, prosjektsvar, samtaler og kvitteringsreferanser kan lagres i nettleseren. Nedlastede dokumentpakker kan også lagres lokalt i appen. Andre med tilgang til nettleseren kan se dem. Under Mine prosjekter kan du slette lokale prosjektdata. Fjern nedlastede filer separat.",
            "Language, addresses, answers, conversations and receipt references may be saved in your browser. Downloaded document packages may also be stored locally in the app. Anyone with access to the browser can see them. Remove local project data in My projects. Delete downloaded files separately.",
          ),
        ],
        [
          t("Vedlegg og KI", "Attachments and AI"),
          t(
            "Vedlegg til samtale og bilder i skjemaet lastes opp ved valg. Vedlegg til faglig gjennomgang lastes opp når du fortsetter. Samtaler og KI-gjennomganger kan sende tekst, eiendomsopplysninger og vedlegg til OpenAI. Regelsjekken kan brukes uten KI. Del bare nødvendige opplysninger og filer du har rett til å dele.",
            "Chat attachments and form photos upload when selected. Review files upload when you continue. Chat and AI reviews may send text, property information and attachments to OpenAI. You can run the rules check without AI. Only share necessary information and files you are authorised to share.",
          ),
        ],
        [
          t("Tilbudsforespørsel og sletting", "Quote requests and deletion"),
          t(
            "Når du sender en forespørsel, lagres kontaktinformasjon, prosjektopplysninger, eventuelle KI-vurderinger og medsendte vedlegg for saksbehandling og oppfølging. Sletting på enheten sletter ikke opplastinger eller innsendte saker. Kontakt oss for spørsmål om lagring, innsyn, retting eller sletting. Oppgi saksnummer hvis du har det.",
            "When you send an enquiry, we store contact information, project details, any AI reviews and included files to review and follow up the case. Removing local data does not delete uploads or submitted requests. Contact us about retention, access, corrections or deletion. Include your reference if available.",
          ),
        ],
      ]
    : [
        [
          t("Foreløpig veiledning", "Preliminary guidance"),
          t(
            "Regelsjekken bygger på dine svar. Den er ikke et vedtak, en bekreftelse av lovlighet eller en faglig prosjektering. Eiendomsdata kan være ufullstendige. Avklar lokale planer, dokumentasjon og nødvendige tillatelser med kommunen og relevant fagperson før arbeid starter.",
            "The check uses your answers. It is not a decision, assurance of compliance or professional design. Property data may be incomplete. Confirm local plans, documentation and any necessary permissions with the municipality and a qualified professional before work begins.",
          ),
        ],
        [
          t("Dokumenter og KI", "Documents and AI"),
          t(
            "KI kan gjøre feil. Skisser og dokumentpakker er utkast, ikke arbeidstegninger eller ferdige søknader. Kontroller alle opplysninger. Eksempeladresser viser demodata og kan ikke brukes til tilbud.",
            "AI can make mistakes. Sketches and case packages are drafts, not construction drawings or completed applications. Check all details. Example properties use demo data and cannot be used for quotes.",
          ),
        ],
        [
          t("Pris og bestilling", "Price and ordering"),
          t(
            "Regelsjekk og tilbudsforespørsel er gratis. Prisene for faglig bistand er anslag. Omfang og endelig pris avtales separat før et oppdrag starter. Ingen betaling, bestilling eller innsending til kommunen skjer gjennom regelsjekken eller tilbudsforespørselen.",
            "The check and quote request are free. Professional fees are estimates. Scope and final prices are agreed separately before work starts. Neither checking nor requesting a quote makes a payment, places an order or submits anything to the municipality.",
          ),
        ],
      ];
  return (
    <>
      <Topbar title={title} />
      <main className="view">
        <h1 className="page-title">{title}</h1>
        <p>
          Bygg Kontroll og Prosjektering AS · Org.nr. 834 635 542
          <br />
          Trondheimsveien 531, 2016 Frogner
          <br />
          <a className="underline" href="mailto:post@soknadsklar.no">
            post@soknadsklar.no
          </a>
        </p>
        {sections.map(([heading, text]) => (
          <section key={heading} className="border-t border-gray-200 pt-5">
            <h2 className="text-lg font-semibold mb-2">{heading}</h2>
            <p className="leading-7">{text}</p>
          </section>
        ))}
        <Link href={privacy ? "/vilkar" : "/personvern"} className="underline">
          {privacy ? t("Vilkår", "Terms") : t("Personvern", "Privacy")}
        </Link>
      </main>
    </>
  );
}
