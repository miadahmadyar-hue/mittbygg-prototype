import { formatKr, getPricing } from "@/lib/data/pricing";
import { useT } from "@/lib/i18n/context";

export function ServicePrice({ slug }: { slug: string }) {
  const t = useT();
  const price = getPricing(slug);
  return (
    <>
      {price.priceKind === "above" && t("Over ", "Above ")}
      {formatKr(price.mittbygg)}
      {price.priceKind === "above" && t(" ekskl. mva.", " excl. VAT")}
    </>
  );
}
