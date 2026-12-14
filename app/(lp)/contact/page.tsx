import { ArrowRightIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ISSUES_URL, REPO_URL, SITE_NAME } from "@/lib/marketing/content";
import { subpageGraph } from "@/lib/marketing/jsonld";
import { Section, Subpage, proseLink, subpageMetadata } from "../_components/Subpage";

const TITLE = `Contact ${SITE_NAME}`;
const DESCRIPTION = `Report a bug or ask a question about ${SITE_NAME} on GitHub Issues. ${SITE_NAME} has no email or phone support; issues are the contact channel.`;

export const metadata = subpageMetadata("/contact", "Contact", DESCRIPTION);

export default function ContactPage() {
  return (
    <Subpage
      crumb="Contact"
      title={TITLE}
      lead={<>Report a bug or ask a question on GitHub Issues. That is the one contact channel for {SITE_NAME}; there is no email or phone support.</>}
      jsonLd={subpageGraph({ path: "/contact", crumb: "Contact", type: "ContactPage", name: TITLE, description: DESCRIPTION })}
    >
      <Section id="github-issues" title="Open an issue">
        <p>
          Describe what you did, what you expected and what happened instead.
          For a failed run, the phase name and the error line from its log help
          the most.
        </p>
        <p>
          <strong>GitHub Issues are public.</strong> Don&apos;t paste API keys,
          passwords, scraped personal data or payment details into an issue.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <a href={ISSUES_URL} rel="noopener" className={buttonVariants({ size: "lg" })}>
            Open GitHub Issues
            <ArrowRightIcon aria-hidden />
          </a>
          <a href={REPO_URL} rel="noopener" className={buttonVariants({ variant: "outline", size: "lg" })}>
            View the repository
          </a>
        </div>
      </Section>

      <Section id="before-you-ask" title="Before you ask">
        <p>
          The <a href="/#faq" className={proseLink}>FAQ</a> answers the common
          questions about pricing, schedules, JavaScript-heavy pages and what{" "}
          {SITE_NAME} can&apos;t do. The <a href="/privacy" className={proseLink}>privacy policy</a>{" "}
          explains how to ask for your data to be deleted.
        </p>
      </Section>
    </Subpage>
  );
}
