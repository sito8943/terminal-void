// The source imports without extensions (`./types`, `../dice`). Node needs the whole file name.

/** `isFolder`: whether a relative specifier names a folder, and so means its index. */
export const withExtensions = (code: string, isFolder: (specifier: string) => boolean): string =>
  code.replace(/(\bfrom\s+|\bimport\s*\(\s*)(["'])(\.\.?(?:\/[^"']*)?)\2/g, (_, start: string, quote: string, specifier: string) => {
    const path = specifier.replace(/\/$/, "");
    const file = path.endsWith(".js") ? path : isFolder(path) ? `${path}/index.js` : `${path}.js`;
    return `${start}${quote}${file}${quote}`;
  });
