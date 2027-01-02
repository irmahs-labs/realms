import type { Plugin } from "vite";

/**
 * What chats and social apps show when a page's address is pasted. They read
 * the HTML the server sends and never run the page's scripts, so vite.config.ts
 * writes each page's own into a copy of index.html at build time.
 */
export interface LinkPreview {
  /** The page's address: "/book-of-shadows/tarot". */
  path: string;
  title: string;
  description: string;
  /** What its picture shows, for someone who can't see it. */
  alt: string;
}

/** A page's picture in public/, 1200 × 630: "/previews/book-of-shadows/tarot.jpg". */
export const pictureOf = (path: string) => `/previews${path}.jpg`;

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");

/** The site's address, from the general preview's own og:url. */
const siteOf = (html: string) => {
  const site = /property="og:url"\s+content="(?<site>[^"]+)"/u.exec(html)
    ?.groups?.site;

  if (!site) {
    throw new Error("index.html has no og:url tag");
  }

  return new URL(site).origin;
};

/** Puts `value` where `pattern` matches. A tag that isn't there stops the build: the page would keep the general one. */
const fill = (html: string, pattern: RegExp, value: string) => {
  if (!pattern.test(html)) {
    throw new Error(`index.html has nothing to fill in for ${pattern}`);
  }

  return html.replace(pattern, () => escapeHtml(value));
};

/** The site's index.html with one page's preview in place of the general one. */
export const withPreview = (html: string, page: LinkPreview): string => {
  const site = siteOf(html);

  const tags = {
    description: page.description,
    "og:description": page.description,
    "og:image": `${site}${pictureOf(page.path)}`,
    "og:image:alt": page.alt,
    "og:title": page.title,
    "og:url": `${site}${page.path}`,
  };

  let filled = fill(html, /(?<=<title>)[^<]*/u, page.title);

  for (const [name, value] of Object.entries(tags)) {
    const content = new RegExp(
      `(?<=<meta\\s+(?:name|property)="${name}"\\s+content=")[^"]*`,
      "u"
    );

    filled = fill(filled, content, value);
  }

  return filled;
};

/** Builds each page's own HTML beside index.html: dist/book-of-shadows/tarot/index.html. */
export const linkPreviews = (pages: readonly LinkPreview[]): Plugin => ({
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const index = bundle["index.html"];

    if (index?.type !== "asset") {
      throw new Error("The build has no index.html to copy for each page");
    }

    for (const page of pages) {
      this.emitFile({
        fileName: `${page.path.slice(1)}/index.html`,
        source: withPreview(String(index.source), page),
        type: "asset",
      });
    }
  },
  name: "link-previews",
});
