import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy · Classidy",
  description: "What Classidy collects, why, who can see it, and how to have it deleted.",
};

const UPDATED = "4 December 2026";

export default function PrivacyPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <>
      <SiteHeader nav={false} />
      <main className="wrap legal">
        <h1>Privacy Policy</h1>
        <p className="legal-updated">Last updated: {UPDATED}</p>

        <p>
          Classidy is a shared timeline for projects: someone starts a project, others join it with its code, and everyone
          adds timed activities and gets reminders. This policy explains what information the Classidy app and the
          classidy.site website handle, why, who can see it, and how to have it deleted. If you have a question, email us
          at {mail}.
        </p>

        <h2>The short version</h2>
        <ul>
          <li>There are no accounts. We never ask for your email address, phone number or password.</li>
          <li>We only keep what a shared timeline needs: the name you choose, the projects you join and the activities in them.</li>
          <li>Anyone who has a project&apos;s code can see that project, including members&apos; names and activities.</li>
          <li>We don&apos;t show ads, don&apos;t use analytics or tracking tools, and don&apos;t sell or share your information for advertising.</li>
          <li>Projects are deleted automatically 30 days after their last day.</li>
        </ul>

        <h2>What we collect</h2>
        <h3>Information you enter</h3>
        <ul>
          <li><strong>Display name.</strong> The name you type when you start or join a project. It is shown to the other people in that project. It doesn&apos;t have to be your real name.</li>
          <li><strong>Projects.</strong> A project&apos;s name, start and end dates, and its 6-character code.</li>
          <li><strong>Activities.</strong> Each activity&apos;s title, start and end time, colour, reminder setting, whether everyone is notified, and the display name of the person who added it.</li>
        </ul>
        <h3>Information created by the app</h3>
        <ul>
          <li><strong>Device key.</strong> When you first open Classidy, it creates a random key on your phone. It identifies your device to the project so that only members can add activities and only you (or the project&apos;s starter) can remove yours. Our server stores only a one-way hash of this key, never the key itself, and it is never shown to anyone.</li>
          <li><strong>Push token.</strong> If you allow notifications, your phone gives Classidy a push token so we can tell you when someone adds an activity to a project you&apos;re in. We store it with your membership of each project and never show it to other members.</li>
          <li><strong>Member colour and join time</strong>, used to draw your avatar and order the member list.</li>
          <li><strong>Sign-in code.</strong> If you ask for a code to use a project on another device, we store only a one-way hash of it, and the hashed keys of the devices you sign in with. Getting a new code turns off the old one; leaving the project on a device removes that device.</li>
        </ul>
        <h3>Technical information</h3>
        <p>
          Like any website or online service, our hosting provider receives the IP address and basic details (such as the
          browser or app version) of each request, and keeps short-lived server logs to run the service and keep it
          secure. We don&apos;t use these to identify or profile you.
        </p>
        <h3>What we don&apos;t collect</h3>
        <p>
          We don&apos;t collect your contacts, location, photos, files, calendar, advertising ID or payment information, and
          the app contains no advertising or analytics software.
        </p>

        <h2>What stays on your phone</h2>
        <p>
          Your device key, display name, the list of projects you&apos;ve joined and a copy of each project&apos;s timeline are
          saved on your phone so Classidy works quickly and offline. Reminders are scheduled by your phone itself from
          that copy. Uninstalling the app, or clearing its data, removes all of this from your phone.
        </p>

        <h2>How we use it</h2>
        <ul>
          <li>To show each project&apos;s timeline and members to the people in it, and keep it up to date for everyone.</li>
          <li>To check that changes come from a member, and that only an activity&apos;s author or the project&apos;s starter removes it.</li>
          <li>To send notifications: reminders before activities (scheduled on your phone) and alerts when someone adds an activity (sent through push services).</li>
          <li>To keep the service running, secure and free of abuse.</li>
        </ul>

        <h2>Who can see your information</h2>
        <p>
          <strong>Anyone with a project&apos;s code</strong>, whether in the app or on its page at classidy.site, can see the
          project&apos;s name and dates, its members&apos; display names, and all of its activities. Only share a code with people
          you want in the project, and don&apos;t put private information in project names, activity titles or your display
          name.
        </p>
        <p>We use a small number of service providers, only to run Classidy:</p>
        <ul>
          <li><strong>Vercel</strong> hosts the website and the API the app talks to.</li>
          <li><strong>Neon</strong> hosts the database where projects, members and activities are stored.</li>
          <li><strong>Expo</strong> relays push notifications, which are then delivered by <strong>Google</strong> (Firebase Cloud Messaging) on Android and <strong>Apple</strong> (Push Notification service) on iPhone and iPad.</li>
        </ul>
        <p>
          These providers process information on our behalf and may store it in the United States or other countries. We
          don&apos;t sell your information, and we only disclose it to others if the law requires us to.
        </p>

        <h2>How long we keep it</h2>
        <ul>
          <li>A project, its members and its activities are deleted from our servers automatically 30 days after the project&apos;s end date.</li>
          <li>When you remove an activity, it is deleted straight away.</li>
          <li>When you leave a project, your membership (display name, colour and push token for that project) is deleted straight away. Activities you added stay in the project, showing your display name, until they are removed or the project is deleted.</li>
          <li>Hosting logs are kept for a short time and then deleted by our hosting provider.</li>
        </ul>

        <h2>Your choices and rights</h2>
        <ul>
          <li>You can change your display name at any time in the app&apos;s Settings.</li>
          <li>You can remove your own activities, and leave any project, from inside the app.</li>
          <li>You can turn notifications off in your phone&apos;s settings.</li>
          <li>
            You can ask us for a copy of your information, or to correct or delete it, by emailing {mail}. Because there
            are no accounts, tell us the project code and your display name so we can find it. Depending on where you
            live, you may also have the right to object to or restrict how we use your information, and to complain to
            your local data protection authority.
          </li>
        </ul>

        <h2>Security</h2>
        <p>
          Information travels between the app, the website and our servers over encrypted connections (HTTPS). Device keys
          are stored only as one-way hashes. No system is perfectly secure, so please don&apos;t put sensitive personal
          information into projects or activities.
        </p>

        <h2>Children</h2>
        <p>
          Classidy is not directed at children under 13, and we don&apos;t knowingly collect information from them. If you
          believe a child has given us information, email {mail} and we will delete it.
        </p>

        <h2>Changes to this policy</h2>
        <p>
          If we change this policy, we&apos;ll update it on this page and change the date at the top. If a change is
          significant, we&apos;ll also mention it in the app.
        </p>

        <h2>Contact us</h2>
        <p>Questions, requests or concerns about privacy: {mail}.</p>
        <p>See also our <Link href="/terms">Terms of Service</Link>.</p>
      </main>
      <SiteFooter />
    </>
  );
}
