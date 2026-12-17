const BULLET = /^([\u2022\u25cf\u25aa\u25e6\u2023*-]|\(?[ivx]{1,4}\)|\d{1,2}[.)]|\(?[a-z][.)])\s+/;
const HEAD = /^(\d+(\.\s?\d+)+\s+\S.{0,70}|[^a-z]{4,60})$/;

type Block = { kind: "h" | "li" | "p"; text: string };

/** Lays the raw lines of a PDF out again as headings, paragraphs and lists. */
function blocks(text: string): Block[] {
  const out: Block[] = [];
  let open = false; // does the last block run on into the next line?
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const bullet = BULLET.test(line);
    if (HEAD.test(line) && /[A-Z]{3}/.test(line)) {
      out.push({ kind: "h", text: line });
      open = false;
    } else if (bullet) {
      out.push({ kind: "li", text: line.replace(BULLET, "") });
      open = !/[.!?]$/.test(line);
    } else if (open) {
      out[out.length - 1].text += ` ${line}`;
      open = !/[.!?:]$/.test(line);
    } else {
      out.push({ kind: "p", text: line });
      open = !/[.!?:]$/.test(line);
    }
  }
  return out;
}

export default function NoteText({ text }: { text: string }) {
  return (
    <>
      {blocks(text).map((b, i) =>
        b.kind === "h" ? <h3 key={i}>{b.text}</h3> : <p key={i} className={b.kind === "li" ? "bullet" : undefined}>{b.text}</p>,
      )}
    </>
  );
}
