import { ServiceInformation } from "@/components/ServiceInformation";

export const metadata = { title: "Vilkår", alternates: { canonical: "/vilkar" } };
export default function Page() {
  return <ServiceInformation privacy={false} />;
}
