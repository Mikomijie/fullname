// Short words that are ordinary words. Any other short word in a capitals title is an abbreviation.
const PLAIN = new Set("a an and are as at be by can do for how in is its key may new non not of on one or the to two use vs why all any has was who aim law".split(" "));

/** Splits "1.3 AIMS OF RESEARCH" into its number and a title that is easy to read. */
export function tidy(title: string): { number: string; name: string } {
  const found = title.match(/^(?:(?:chapter|unit)\s+)?(\d+(?:\.\s?\d+)*)[.:)]?\s+(.+)$/i);
  let name = (found ? found[2] : title).replace(/[\s,;:]+$/, "");
  // Whole lines in capitals are hard to read.
  if (name === name.toUpperCase()) {
    name = name.replace(/[A-Z]+/g, (w) => (w.length > 1 && w.length <= 3 && !PLAIN.has(w.toLowerCase()) ? w : w.toLowerCase()));
    name = name.charAt(0).toUpperCase() + name.slice(1);
  }
  return { number: found ? found[1].replace(/\s/g, "") : "", name };
}
