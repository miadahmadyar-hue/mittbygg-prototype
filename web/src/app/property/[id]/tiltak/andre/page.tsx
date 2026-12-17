"use client";
import { redirect, useParams } from "next/navigation";
import { listProjects, useProjectRevision } from "@/lib/projects";
import { ConversationalWizard } from "@/components/wizards/ConversationalWizard";
import { PropertyLoader } from "@/components/PropertyLoader";
import { AndreWizard } from "@/components/wizards/AndreWizard";
export default function Page() {
  const { id } = useParams<{ id: string }>();
  // Keep existing drafts accessible without starting new projects from old links.
  if (useProjectRevision() < 0) return null;
  if (!listProjects(id).some((project) => project.slug === "andre")) {
    redirect(`/property/${encodeURIComponent(id)}/tiltak`);
  }
  return <PropertyLoader>{(p) => <ConversationalWizard p={p} slug="andre"><AndreWizard p={p} /></ConversationalWizard>}</PropertyLoader>;
}
