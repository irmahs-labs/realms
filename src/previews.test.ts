import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { APP_NAME } from "./lib/brand";
import { pictureOf, withPreview } from "./lib/link-preview";
import { PREVIEWS } from "./previews";
import { REALMS, pathOf } from "./realms";

const INDEX = readFileSync("index.html", "utf-8").replaceAll(
  "%APP_NAME%",
  APP_NAME
);

/** Each page's address, and the title its preview should have. */
const PAGES = REALMS.flatMap((realm) =>
  realm.pages.map((page) => ({
    path: pathOf(realm, page),
    title: [...(page.slug ? [page.name.en] : []), realm.name.en, APP_NAME].join(
      " · "
    ),
  }))
);

const PATHS = PAGES.map(({ path }) => path);

const readPicture = (path: string) => readFileSync(`public${pictureOf(path)}`);

/** A JPEG's width and height, from its start-of-frame marker. */
const sizeOf = (jpeg: Buffer) => {
  let at = 2;

  while (at < jpeg.length) {
    const marker = jpeg.readUInt8(at + 1);

    if (marker === 0xc0 || marker === 0xc2) {
      return [jpeg.readUInt16BE(at + 7), jpeg.readUInt16BE(at + 5)];
    }

    at += 2 + jpeg.readUInt16BE(at + 2);
  }

  return null;
};

const unescapeHtml = (text: string) =>
  text
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&amp;", "&");

/** The title and every named tag in the HTML, as a chat app reads them. */
const tagsIn = (html: string) => {
  const title = /<title>(?<title>[^<]*)</u.exec(html)?.groups?.title;

  const named = html.matchAll(
    /<meta\s+(?:name|property)="(?<name>[^"]+)"\s+content="(?<content>[^"]*)"/gu
  );

  return Object.fromEntries([
    ["title", unescapeHtml(title ?? "")],
    ...Array.from(named, ({ groups }) => [
      groups?.name,
      unescapeHtml(groups?.content ?? ""),
    ]),
  ]);
};

describe("link previews", () => {
  it("gives every realm's page its own, under its own name", () => {
    expect(PREVIEWS.map(({ path, title }) => ({ path, title }))).toEqual(PAGES);
  });

  it.each(REALMS)("says $slug's line on its first page", ({ blurb, slug }) => {
    expect(PREVIEWS).toContainEqual(
      expect.objectContaining({ description: blurb.en, path: `/${slug}` })
    );
  });

  it.each(PATHS)("has a picture of %s, 1200 × 630", (path) => {
    expect(sizeOf(readPicture(path))).toEqual([1200, 630]);
  });

  it("never says or shows the same thing twice", () => {
    const pictures = [
      readFileSync("public/og.jpg"),
      ...PATHS.map((path) => readPicture(path)),
    ].map((picture) => picture.toString("base64"));

    expect(new Set(pictures).size).toBe(pictures.length);

    for (const field of ["title", "description", "alt"] as const) {
      const said = PREVIEWS.map((page) => page[field]);

      expect(said).not.toContain("");
      expect(new Set(said).size).toBe(said.length);
    }
  });

  it.each(PREVIEWS)("writes $path’s into its HTML", (page) => {
    expect(tagsIn(withPreview(INDEX, page))).toMatchObject({
      description: page.description,
      "og:description": page.description,
      "og:image": `https://realms.irmahs.dev/previews${page.path}.jpg`,
      "og:image:alt": page.alt,
      "og:title": page.title,
      "og:url": `https://realms.irmahs.dev${page.path}`,
      title: page.title,
      "twitter:card": "summary_large_image",
    });
  });

  it("keeps the site's own preview on its home page", () => {
    expect(tagsIn(INDEX)).toMatchObject({
      "og:image": "https://realms.irmahs.dev/og.jpg",
      "og:title": APP_NAME,
      "og:url": "https://realms.irmahs.dev/",
    });
  });

  it("refuses an index.html without a tag to fill in", () => {
    const [page] = PREVIEWS;

    expect(
      () => page && withPreview(INDEX.replace("og:image:alt", "x"), page)
    ).toThrow("og:image:alt");
  });

  it("writes quotes, ampersands and dollars safely", () => {
    const html = withPreview(INDEX, {
      alt: "",
      description: 'Say "hi" & <go>',
      path: "/x",
      title: "$1 & co",
    });

    expect(tagsIn(html)).toMatchObject({
      description: 'Say "hi" & <go>',
      title: "$1 & co",
    });
  });
});
