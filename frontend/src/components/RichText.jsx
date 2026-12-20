// Renders post text with clickable #hashtags, highlighted @mentions and safe links.
const TOKEN = /(#[A-Za-z0-9_]{2,30}|@[A-Za-z0-9_]{3,20}|https?:\/\/[^\s<]+)/g;

export default function RichText({ text, onTag, onUser }) {
  return text.split(TOKEN).map((part, i) => {
    if (part.startsWith('#')) return <button key={i} className="tag" onClick={() => onTag?.(part.slice(1).toLowerCase())}>{part}</button>;
    if (part.startsWith('@')) return <button key={i} className="mention" onClick={() => onUser?.(part.slice(1))}>{part}</button>;
    if (/^https?:\/\//.test(part)) return <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow">{part}</a>;
    return part;
  });
}
