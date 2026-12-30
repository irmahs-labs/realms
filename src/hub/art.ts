/** The hub's pictures, by name, at the addresses the build gives them. */
const FILES = import.meta.glob<string>("./art/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});

export const art = (name: string): string => {
  const url = FILES[`./art/${name}.webp`];

  if (!url) {
    throw new Error(`There is no picture called ${name}`);
  }

  return url;
};
