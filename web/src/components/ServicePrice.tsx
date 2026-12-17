import { formatServicePrice, getPricing } from "@/lib/data/pricing";
import { useT } from "@/lib/i18n/context";

export function ServicePrice({ slug, columns = false }: { slug: string; columns?: boolean }) {
  const t = useT();
  const { excludingVat, includingVat } = formatServicePrice(getPricing(slug));
  const excl = t("ekskl. mva.", "excl. VAT");
  const incl = t("inkl. mva.", "incl. VAT");
  if (columns) {
    return (
      <>
        <span>{excludingVat}<span className="sr-only"> {excl}</span></span>
        <span>{includingVat}<span className="sr-only"> {incl}</span></span>
      </>
    );
  }
  return (
    <>
      <span className="whitespace-nowrap">{excludingVat} {excl}</span>{" "}
      <span className="whitespace-nowrap">({includingVat} {incl})</span>
    </>
  );
}
