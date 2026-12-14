// Schema.org nodes shared by the public pages. Every page's @graph includes
// the entities it points at by @id, so each document's references resolve
// on their own. Only real, public facts: the GitHub repo and its owner.
import {
  AUTHOR_NAME,
  AUTHOR_URL,
  ISSUES_URL,
  LAST_UPDATED,
  REPO_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  siteUrl,
} from "@/lib/marketing/content";

export const ids = (url = siteUrl()) => ({
  organization: `${url}/#organization`,
  website: `${url}/#website`,
  author: `${url}/#author`,
  app: `${url}/#app`,
  source: `${url}/#source`,
});

export function authorNode() {
  return {
    "@type": "Person",
    "@id": ids().author,
    name: AUTHOR_NAME,
    url: AUTHOR_URL,
    // The GitHub avatar and the role the public repo shows (its owner and maintainer)
    image: `${AUTHOR_URL}.png`,
    jobTitle: `Maintainer, ${SITE_NAME}`,
    sameAs: [AUTHOR_URL],
  };
}

export function organizationNode() {
  const url = siteUrl();
  return {
    "@type": "Organization",
    "@id": ids().organization,
    name: SITE_NAME,
    url,
    description: `The maker of ${SITE_NAME}, a no-code, visual web scraping workflow builder with scheduled runs and per-step credit pricing.`,
    logo: {
      "@type": "ImageObject",
      url: `${url}/icons/icon-512.png`,
      width: 512,
      height: 512,
    },
    founder: { "@id": ids().author },
    sameAs: [REPO_URL],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      url: ISSUES_URL,
      availableLanguage: "en",
    },
  };
}

export function websiteNode() {
  const url = siteUrl();
  return {
    "@type": "WebSite",
    "@id": ids().website,
    name: SITE_NAME,
    url,
    description: SITE_DESCRIPTION,
    publisher: { "@id": ids().organization },
    inLanguage: "en",
  };
}

export function sourceCodeNode() {
  return {
    "@type": "SoftwareSourceCode",
    "@id": ids().source,
    name: `${SITE_NAME} source code`,
    codeRepository: REPO_URL,
    programmingLanguage: "TypeScript",
    author: { "@id": ids().author },
    targetProduct: { "@id": ids().app },
  };
}

/** A subpage (About, Contact, Privacy, Terms) with its breadcrumb trail. */
export function subpageGraph({
  path,
  crumb,
  type,
  name,
  description,
}: {
  path: string;
  crumb: string;
  type: "AboutPage" | "ContactPage" | "WebPage";
  name: string;
  description: string;
}) {
  const url = siteUrl();
  const pageUrl = `${url}${path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationNode(),
      authorNode(),
      websiteNode(),
      {
        "@type": type,
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name,
        description,
        isPartOf: { "@id": ids().website },
        about: { "@id": ids().organization },
        author: { "@id": ids().author },
        publisher: { "@id": ids().organization },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        datePublished: LAST_UPDATED,
        dateModified: LAST_UPDATED,
        inLanguage: "en",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${url}/` },
          { "@type": "ListItem", position: 2, name: crumb, item: pageUrl },
        ],
      },
    ],
  };
}

/** JSON.stringify output with "<" escaped, so no tag can break out. */
export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
