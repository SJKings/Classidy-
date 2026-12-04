import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service · Classidy",
  description: "The rules for using the Classidy app and website.",
};

const UPDATED = "4 December 2026";

export default function TermsPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <>
      <SiteHeader nav={false} />
      <main className="wrap legal">
        <h1>Terms of Service</h1>
        <p className="legal-updated">Last updated: {UPDATED}</p>

        <p>
          These terms are the agreement between you and Classidy for using the Classidy app and the classidy.site
          website (together, &quot;Classidy&quot;). By using Classidy you agree to them. If you don&apos;t agree, please
          don&apos;t use Classidy. Our <Link href="/privacy">Privacy Policy</Link> explains how we handle information and is
          part of these terms.
        </p>

        <h2>1. Using Classidy</h2>
        <ul>
          <li>You must be at least 13 years old to use Classidy. If you&apos;re under the age of majority where you live, you need a parent or guardian&apos;s permission.</li>
          <li>Classidy is free to use. We may add paid features in future, and we&apos;ll tell you before anything you use starts to cost money.</li>
          <li>There are no accounts. Your phone keeps a private key that identifies your device to the projects you join. If you uninstall the app or clear its data, that key is lost and you&apos;ll need to join your projects again with their codes.</li>
        </ul>

        <h2>2. Projects and project codes</h2>
        <ul>
          <li>Anyone who has a project&apos;s code can view it and join it. Treat a code like a link you&apos;re sharing: give it only to people you want in the project.</li>
          <li>The person who starts a project can remove any activity in it. Every member can add activities and remove their own.</li>
          <li>Projects are deleted automatically 30 days after their end date, together with their members and activities.</li>
        </ul>

        <h2>3. Your content</h2>
        <p>
          &quot;Your content&quot; means what you put into Classidy: your display name, project names and activity details.
        </p>
        <ul>
          <li>You keep ownership of your content.</li>
          <li>You give Classidy permission to store, copy and show your content to the members of your projects and to anyone with the project&apos;s code, only as needed to run Classidy. This permission ends when your content is deleted.</li>
          <li>You&apos;re responsible for your content and must have the right to share it. Don&apos;t put sensitive personal information, such as health, financial or identity details, into projects or activities.</li>
        </ul>

        <h2>4. What you must not do</h2>
        <p>When you use Classidy, you must not:</p>
        <ul>
          <li>post content that is illegal, harassing, hateful, threatening, sexually explicit, or that infringes anyone else&apos;s rights;</li>
          <li>impersonate someone else or mislead people about who you are;</li>
          <li>use Classidy to send spam or unwanted messages;</li>
          <li>try to guess project codes, access projects you weren&apos;t given a code for, or get around how Classidy controls who can change what;</li>
          <li>interfere with or overload Classidy, for example with automated requests, scraping or attacks; or</li>
          <li>copy, reverse engineer or resell Classidy, except where the law allows it.</li>
        </ul>
        <p>
          We may remove content or projects that break these rules, and block devices from using Classidy, to protect
          other people and the service.
        </p>

        <h2>5. Reminders and notifications</h2>
        <p>
          Classidy schedules reminders on your phone and sends notifications through Apple, Google and Expo. Delivery
          depends on your phone&apos;s settings, battery saving, network connection and those services, so reminders can
          be late or missed. <strong>Don&apos;t rely on Classidy for anything where a missed reminder could cause harm</strong>,
          such as taking medication, safety checks or other critical deadlines.
        </p>

        <h2>6. Changes and availability</h2>
        <p>
          We&apos;re always working on Classidy, so features may change or be removed. We try to keep it running, but it
          may sometimes be unavailable, for example during maintenance or outages. We may stop offering Classidy; if we do,
          we&apos;ll give reasonable notice in the app or on this website where we can.
        </p>

        <h2>7. Our content</h2>
        <p>
          The Classidy name, logo, app and website (other than your content) belong to Classidy. These terms give you
          permission to use the app and website for your own projects; they don&apos;t give you any other rights to them.
        </p>

        <h2>8. Disclaimer</h2>
        <p>
          Classidy is provided &quot;as is&quot; and &quot;as available&quot;. To the extent the law allows, we make no promises
          that it will be uninterrupted, error-free or fit for a particular purpose, or that content in it is accurate.
          Some places don&apos;t allow these exclusions, so some of them may not apply to you.
        </p>

        <h2>9. Limitation of liability</h2>
        <p>
          To the extent the law allows, Classidy is not liable for indirect or consequential losses, or for loss of data,
          profits or opportunities, arising from your use of Classidy, including missed or late reminders. Nothing in
          these terms limits liability that can&apos;t be limited by law, or your rights as a consumer under the laws where
          you live.
        </p>

        <h2>10. Stopping using Classidy</h2>
        <p>
          You can stop using Classidy at any time: leave your projects and uninstall the app. If you want your information
          deleted sooner than the automatic deletion, email {mail}.
        </p>

        <h2>11. Changes to these terms</h2>
        <p>
          We may update these terms. We&apos;ll post the new version on this page and change the date at the top, and
          we&apos;ll mention significant changes in the app. If you keep using Classidy after a change, the new terms
          apply.
        </p>

        <h2>12. Contact us</h2>
        <p>Questions about these terms: {mail}.</p>
      </main>
      <SiteFooter />
    </>
  );
}
