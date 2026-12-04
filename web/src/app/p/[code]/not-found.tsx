import Link from "next/link";
import { SiteHeader } from "@/components/SiteChrome";
import { CodeForm } from "@/components/CodeForm";

export default function NotFound() {
  return (
    <>
      <SiteHeader nav={false} />
      <main className="wrap section" style={{ alignItems: "flex-start" }}>
        <h1 className="h2">We couldn&apos;t find that project</h1>
        <p className="lede">Check the code with the person who shared it. Codes look like K4P-29X.</p>
        <CodeForm />
        <Link href="/">Back to the home page</Link>
      </main>
    </>
  );
}
