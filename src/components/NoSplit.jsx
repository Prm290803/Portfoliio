// Renders text so a word (including hyphenated ones like "AI-Powered") is never
// split across lines; lines still wrap at the spaces between words.
export default function NoSplit({ text = "" }) {
  const words = String(text).split(/\s+/).filter(Boolean);
  return words.map((word, i) => (
    <span key={i}>
      <span className="nowrap-word">{word}</span>
      {i < words.length - 1 ? " " : null}
    </span>
  ));
}
