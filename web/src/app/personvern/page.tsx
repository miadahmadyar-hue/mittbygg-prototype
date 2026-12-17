import { ServiceInformation } from "@/components/ServiceInformation";

export const metadata = { title: "Personvern", alternates: { canonical: "/personvern" } };
export default function Page() {
  return <ServiceInformation privacy={true} />;
}
