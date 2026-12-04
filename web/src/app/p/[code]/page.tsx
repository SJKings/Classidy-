import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadBundle } from "@/lib/api";
import { formatCode, normaliseCode } from "@/lib/codes";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { ProjectView } from "@/components/ProjectView";

export const dynamic = "force-dynamic";

async function getBundle(raw: string) {
  const code = normaliseCode(raw);
  return code ? loadBundle(code) : null;
}

export async function generateMetadata({ params }: PageProps<"/p/[code]">): Promise<Metadata> {
  const bundle = await getBundle((await params).code);
  return { title: bundle ? `${bundle.project.name} · Classidy` : "Project not found · Classidy", robots: { index: false } };
}

export default async function ProjectPage({ params }: PageProps<"/p/[code]">) {
  const bundle = await getBundle((await params).code);
  if (!bundle) notFound();
  return (
    <>
      <SiteHeader nav={false} />
      <main>
        <ProjectView bundle={bundle} displayCode={formatCode(bundle.project.code)} />
      </main>
      <SiteFooter />
    </>
  );
}
