"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Topbar } from "@/components/ui/Topbar";
import { SavedProjects } from "@/components/SavedProjects";
import { useT } from "@/lib/i18n/context";
import { loadProperty } from "@/lib/data/property";
import { forgetProperty, listPropertyIds, useProjectRevision } from "@/lib/projects";
import { deletePropertyDocuments } from "@/lib/documents";
import { useSiteLinks } from "@/lib/navigation";

export default function Projects() {
  const t = useT();
  const revision = useProjectRevision();
  const ids = revision < 0 ? [] : listPropertyIds();
  const { start, website, projects } = useSiteLinks();
  return (
    <>
      <Topbar title={t("Mine prosjekter", "My projects")} />
      <main className="view">
        <h1 className="page-title">{t("Mine prosjekter", "My projects")}</h1>
        <p>
          {t(
            "Lagret i denne nettleseren på denne enheten. Ingen konto eller synkronisering. Slett utkast på delte enheter.",
            "Saved in this browser on this device. No account or sync. Remove drafts on shared devices.",
          )}
        </p>
        <div className="flex flex-wrap gap-4 items-center">
          <a className="primary-link" href={start()}>
            <Plus size={18} />
            {t("Ny regelsjekk", "New check")}
          </a>
          {website && (
            <a href={projects} className="underline">
              {t("Se prosjekter i appen", "See projects in the app")}
            </a>
          )}
        </div>
        {!ids.length && revision >= 0 && (
          <p>{t("Ingen lagrede eiendommer her ennå.", "No properties saved here yet.")}</p>
        )}
        {ids.map((id) => (
          <Property key={id} id={id} />
        ))}
        <Link href="/personvern" className="underline text-sm">
          {t("Personvern og lagring", "Privacy and storage")}
        </Link>
      </main>
    </>
  );
}

function Property({ id }: { id: string }) {
  const t = useT();
  const [title, setTitle] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    loadProperty(id).then((p) => {
      if (active && p) setTitle([p.street, p.city, p.bygg.demo && "Demo"].filter(Boolean).join(" · "));
    });
    return () => {
      active = false;
    };
  }, [id]);
  async function remove() {
    if (
      !confirm(
        t(
          "Slette alle utkast og dokumenter for denne eiendommen i nettleseren? Innsendte saker berøres ikke.",
          "Remove all drafts and documents for this property from this browser? Submitted cases are not affected.",
        ),
      )
    )
      return;
    try {
      await deletePropertyDocuments(id);
      forgetProperty(id);
    } catch {
      setError(true);
    }
  }
  return (
    <section className="border-t pt-5 border-gray-200">
      <div className="flex items-center gap-3 justify-between mb-4">
        <Link href={"/property/" + id} className="text-xl font-semibold underline break-all">
          {title || t("Eiendom", "Property")}
        </Link>
        <button
          title={t("Slett lokale data", "Delete local data")}
          aria-label={t("Slett lokale data", "Delete local data") + " " + title}
          onClick={remove}
          className="p-3 text-red-800"
        >
          <Trash2 size={19} />
        </button>
      </div>
      {error && (
        <p role="alert">
          {t(
            "Kunne ikke slette alle data. Kontroller nettleserens lagring.",
            "Unable to remove all data. Check browser storage.",
          )}
        </p>
      )}
      <SavedProjects propertyId={id} compact />
    </section>
  );
}
