import { useT } from "@/lib/i18n/context";

export function UploadNotice() {
  const t = useT();
  return (
    <p className="text-sm text-gray-700">
      {t(
        "Del bare filer du har rett til å dele. Fjern fødselsnummer, ansikter og andre unødvendige personopplysninger. Vedlegg kan behandles av KI ved gjennomgang.",
        "Share only files you are authorised to share. Remove national ID numbers, faces and other unnecessary personal details. AI may process files during review.",
      )}{" "}
      <a href="/personvern" target="_blank" className="underline">
        {t("Personvern", "Privacy")}
      </a>
    </p>
  );
}
