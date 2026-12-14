import { ISSUES_URL, SITE_NAME } from "@/lib/marketing/content";
import { subpageGraph } from "@/lib/marketing/jsonld";
import { NotLegalAdvice, Section, Subpage, proseLink, subpageMetadata } from "../_components/Subpage";

const TITLE = `${SITE_NAME} privacy policy`;
const DESCRIPTION = `What ${SITE_NAME} stores (account id, workflows, run logs, purchases, encrypted credentials), which services it shares data with (Clerk, Stripe, OpenAI) and how to ask for deletion.`;

export const metadata = subpageMetadata("/privacy", "Privacy policy", DESCRIPTION);

// Every statement here is checked against the code: prisma/schema.prisma (what
// is stored), lib/encryption.ts (AES-256), lib/workflow/executionWorkflow.ts
// (run logs, redacted credential inputs), lib/stripe/* (purchases),
// ExtractDataWithAIExecutor.ts (OpenAI), components/providers (theme storage).
export default function PrivacyPage() {
  return (
    <Subpage
      crumb="Privacy"
      title={TITLE}
      lead={<>What {SITE_NAME} stores when you use it, which outside services see your data, and how to ask for it to be deleted.</>}
      jsonLd={subpageGraph({ path: "/privacy", crumb: "Privacy", type: "WebPage", name: TITLE, description: DESCRIPTION })}
    >
      <NotLegalAdvice what="policy" />

      <Section id="account" title="Your account (Clerk)">
        <p>
          Sign-up and sign-in are handled by{" "}
          <a href="https://clerk.com/legal/privacy" rel="noopener" className={proseLink}>Clerk</a>.
          Clerk stores your account details, such as your email address and how
          you sign in, on its own servers. {SITE_NAME}&apos;s database keeps
          only your Clerk user id, which links your workflows, runs, balance
          and credentials to you.
        </p>
      </Section>

      <Section id="what-we-store" title="What the app stores">
        <p>In {SITE_NAME}&apos;s PostgreSQL database:</p>
        <ul>
          <li><strong>Workflows:</strong> name, description, the tasks and their settings, schedule and status.</li>
          <li>
            <strong>Runs and logs:</strong> for each run, every step&apos;s status,
            inputs, outputs, log lines and the credits it used. Outputs can
            include data the workflow scraped. Credential inputs are stored
            redacted, not as the secret.
          </li>
          <li><strong>Credit balance:</strong> how many credits you have.</li>
          <li><strong>Credentials:</strong> the name, type and value you save, with the value encrypted using AES-256 before it is stored. It is never shown again after you save it.</li>
          <li>
            <strong>Purchases:</strong> the Stripe Checkout session id, a
            description of the pack, the amount, the currency and the date.
          </li>
        </ul>
      </Section>

      <Section id="payments" title="Payments (Stripe)">
        <p>
          Credit packs are paid through{" "}
          <a href="https://stripe.com/privacy" rel="noopener" className={proseLink}>Stripe Checkout</a>.
          You enter card details on Stripe&apos;s page; {SITE_NAME} never receives
          or stores them. The app only records the purchase details listed above.
        </p>
      </Section>

      <Section id="services" title="Data your workflows send">
        <ul>
          <li>
            <strong>Websites you scrape:</strong> the headless browser visits the
            URLs in your workflows from {SITE_NAME}&apos;s servers, so those sites
            see a request from the server, not from you.
          </li>
          <li>
            <strong>OpenAI:</strong> only when a run reaches Extract data with AI.
            That task sends the page content and your prompt to OpenAI with your
            own API key, under{" "}
            <a href="https://openai.com/policies/privacy-policy" rel="noopener" className={proseLink}>OpenAI&apos;s terms</a>.
            No other part of the app calls OpenAI.
          </li>
          <li>
            <strong>Webhooks and email:</strong> Deliver via webhook posts data to
            the URL you enter, and Send email sends through the SMTP server in
            your credential.
          </li>
        </ul>
      </Section>

      <Section id="cookies" title="Cookies and local storage">
        <p>
          Signing in sets Clerk&apos;s session cookies, which keep you signed in.
          Your light or dark theme choice is saved in your browser&apos;s local
          storage. {SITE_NAME} has no analytics, tracking or advertising scripts.
        </p>
      </Section>

      <Section id="deletion" title="Deleting your data">
        <p>
          You can delete workflows and credentials in the app at any time.
          Deleting a workflow also deletes its runs and their logs. To have your
          whole account and everything linked to it deleted, open an issue on{" "}
          <a href={ISSUES_URL} rel="noopener" className={proseLink}>GitHub Issues</a>.
          Issues are public, so don&apos;t include personal details or secrets in it.
        </p>
      </Section>
    </Subpage>
  );
}
