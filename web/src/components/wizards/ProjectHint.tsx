import { useT } from "@/lib/i18n/context";

export function ProjectHint({ slug, type }: { slug: string; type: unknown }) {
  const t = useT();
  const advice: Record<string, string> = {
    vegg: t(
      "Er du usikker på bæringen, velg «Vet ikke». Ikke riv før en fagperson har avklart konstruksjonen.",
      "Unsure whether the wall carries a load? Choose ‘Unknown’. Do not demolish until a professional has checked the structure.",
    ),
    kjeller: t(
      "Begynn med dagens og ønsket bruk. Eksakte mål kan legges til senere.",
      "Start with current and intended use. Exact measurements can be added later.",
    ),
    boenhet: t(
      "En hybel kan være en del av egen bolig. Beskriv om leietaker har egen inngang, bad og kjøkken, og om det er en intern forbindelse.",
      "A rented room may be part of your home. Consider a private entrance, kitchen, bathroom and any internal connection.",
    ),
    brygge: t(
      "En brygge trenger en stedsspesifikk vurdering. Ta med kart og tidligere vedtak til fagpersonen.",
      "A dock needs a site-specific review. Gather maps and previous decisions for the specialist.",
    ),
    geolograpport: t(
      "Vi avklarer hvilken fagperson du trenger. Regelsjekken gir ikke en grunnrapport eller sikkerhetsvurdering.",
      "Identify the specialist you need. This check does not provide a ground report or site safety assessment.",
    ),
    bruksendring: t(
      "Bruk siste godkjente tegning og vedtak som utgangspunkt, ikke bare det rommet brukes til i dag.",
      "Start with the latest approved drawing and decision, not just how you use the room today.",
    ),
    tak:
      type === "bygge_loft"
        ? t(
            "For loftet bør du også avklare godkjent rombruk, trapp, rømning og takhøyde.",
            "For an attic conversion, also check approved use, stairs, escape routes and ceiling height.",
          )
        : t(
            "Velg om du skal endre selve taket eller innrede loftet.",
            "Choose whether you are changing the roof itself or converting the attic.",
          ),
    anneks: t(
      "Start med hvordan bygget skal brukes, også hvis overnatting bare er planlagt av og til.",
      "Start with the intended use, including occasional overnight stays.",
    ),
    levegg: t(
      "Finn høyde, lengde og avstand til nabogrensen. Du kan laste ned resultatet gratis.",
      "Check the height, length and distance to the boundary. Download your result for free.",
    ),
  };
  if (slug === "tilbygg")
    return (
      <details className="text-sm">
        <summary className="font-semibold">
          {t("Hvordan måler jeg avstanden?", "How do I measure the distance?")}
        </summary>
        <figure className="mt-3 max-w-sm">
          <div className="grid grid-cols-[35%_25%_40%] items-center text-center text-sm border-r-2 border-dashed border-orange-600 py-3">
            <span className="py-8 bg-green-600 text-white">{t("Hus", "House")}</span>
            <span className="bg-green-100 py-4">{t("Tilbygg", "Extension")}</span>
            <span>← {t("Avstand", "Distance")} →</span>
          </div>
          <figcaption className="text-xs text-right mt-1">
            {t(
              "Stiplet linje: nabogrense. Illustrasjon, ikke i målestokk.",
              "Dashed line: property boundary. Illustration, not to scale.",
            )}
          </figcaption>
        </figure>
      </details>
    );
  return advice[slug] ? <p className="text-sm text-gray-700">{advice[slug]}</p> : null;
}
