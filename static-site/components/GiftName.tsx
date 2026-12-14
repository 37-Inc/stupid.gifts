/** Keep hyphenated words together when they fit, without editing the product name. */
export function GiftName({ name }: { name: string }) {
  return name.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 ? <span key={index} className="gift-compound">{part}</span> : part
  );
}
