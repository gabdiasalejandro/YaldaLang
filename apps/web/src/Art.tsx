import { useState } from "react";
import { es as m } from "@yalda/i18n";

/**
 * An illustration. One that is not drawn yet keeps the same ratio and shows its description, so
 * the layout never jumps and the scene stays readable.
 */
export function Art({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <figure className={"art art-placeholder " + className} role="img" aria-label={alt}>
        <span className="art-placeholder-tag">{m.imagePending}</span>
        <figcaption>{alt}</figcaption>
      </figure>
    );
  return <img className={"art " + className} src={src} alt={alt} onError={() => setFailed(true)} />;
}

/** A speaker's portrait; a screentone block stands in while it is missing. */
export function Portrait({ src, className = "" }: { src?: string; className?: string }) {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) return <span className={"portrait portrait-fallback " + className} aria-hidden="true" />;
  return <img className={"portrait " + className} src={src} alt="" onError={() => setFailed(src)} />;
}
