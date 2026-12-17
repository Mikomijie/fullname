/** Splits "1.3 AIMS OF RESEARCH" into its number and a title that is easy to read. */
export function tidy(title: string): { number: string; name: string } {
  const found = title.match(/^(?:(?:chapter|unit)\s+)?(\d+(?:\.\s?\d+)*)[.:)]?\s+(.+)$/i);
  let name = found ? found[2] : title;
  // Whole lines in capitals are hard to read.
  if (name === name.toUpperCase()) name = name.charAt(0) + name.slice(1).toLowerCase();
  return { number: found ? found[1].replace(/\s/g, "") : "", name };
}
