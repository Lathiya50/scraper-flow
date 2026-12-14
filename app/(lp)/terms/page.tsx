import { FREE_CREDITS, ISSUES_URL, SITE_NAME } from "@/lib/marketing/content";
import { subpageGraph } from "@/lib/marketing/jsonld";
import { NotLegalAdvice, Section, Subpage, proseLink, subpageMetadata } from "../_components/Subpage";

const TITLE = `${SITE_NAME} terms of use`;
const DESCRIPTION = `Plain-language terms for ${SITE_NAME}: prepaid credits charged per step, no subscription, acceptable use when scraping, the service provided as is, and contact through GitHub Issues.`;

export const metadata = subpageMetadata("/terms", "Terms of use", DESCRIPTION);

// Credit rules match lib/workflow/executionWorkflow.ts (each step is charged
// before it runs; later steps after a failure never run) and the landing copy.
export default function TermsPage() {
  return (
    <Subpage
      crumb="Terms"
      title={TITLE}
      lead={<>The rules for using {SITE_NAME}, in plain language: how credits work, what you may scrape, and what the service does and doesn&apos;t promise.</>}
      jsonLd={subpageGraph({ path: "/terms", crumb: "Terms", type: "WebPage", name: TITLE, description: DESCRIPTION })}
    >
      <NotLegalAdvice what="page" />

      <Section id="credits" title="Credits and payment">
        <ul>
          <li>New accounts get {FREE_CREDITS} free credits. More credits are bought in prepaid packs through Stripe Checkout; there is no subscription.</li>
          <li>
            Each task has a fixed cost, listed in the{" "}
            <a href="/#tasks" className={proseLink}>task list</a>. A step&apos;s
            credits are taken from your balance when that step runs, including
            a step that then fails. Steps that never run, such as the ones after
            a failed step, cost nothing.
          </li>
          <li>A run needs enough credits for its steps; scheduled runs check your balance before they start.</li>
          <li>Credits don&apos;t expire with a billing cycle.</li>
          <li>For a problem with a purchase, open an issue on <a href={ISSUES_URL} rel="noopener" className={proseLink}>GitHub Issues</a> (without card details).</li>
        </ul>
      </Section>

      <Section id="acceptable-use" title="Acceptable use">
        <p>You are responsible for what your workflows do. When you scrape:</p>
        <ul>
          <li>Respect the terms of the sites you scrape and their robots.txt rules.</li>
          <li>Don&apos;t collect or process personal data unlawfully.</li>
          <li>Don&apos;t overload sites with requests or use workflows to attack, spam or break into anything.</li>
          <li>
            Don&apos;t try to reach private or internal network addresses. The
            app blocks them, and trying to get around that block is not allowed.
          </li>
          <li>Keep your own API keys and SMTP passwords safe, and use only ones you are allowed to use.</li>
        </ul>
      </Section>

      <Section id="as-is" title="The service is provided as is">
        <p>
          {SITE_NAME} is provided as is, without guarantees. Websites change and
          scrapers can stop working, runs can fail, and the service can be
          unavailable or change. Check the run logs for what each step did.
        </p>
      </Section>

      <Section id="your-data" title="Your data">
        <p>
          Your workflows, run results and credentials stay yours. How they are
          stored and shared is described in the{" "}
          <a href="/privacy" className={proseLink}>privacy policy</a>.
        </p>
      </Section>

      <Section id="contact" title="Questions">
        <p>
          Ask on <a href={ISSUES_URL} rel="noopener" className={proseLink}>GitHub Issues</a>{" "}
          or see the <a href="/contact" className={proseLink}>contact page</a>.
        </p>
      </Section>
    </Subpage>
  );
}
