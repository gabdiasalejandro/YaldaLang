import { useSyncExternalStore } from "react";
import { es as m } from "@yalda/i18n";
import { Glyph, glyphs } from "./Icon";
import { updates } from "./pwa";

/** Small banner at the top when a new version is installed and waiting; never blocks the screen. */
export function UpdateBanner() {
  const available = useSyncExternalStore(updates.subscribe, updates.available);
  if (!available) return null;
  return (
    <div className="update-banner" role="status">
      <span>{m.updateAvailable}</span>
      <button className="update-apply" onClick={() => updates.apply()}>
        {m.updateApply}
      </button>
      <button className="update-dismiss" aria-label={m.updateDismiss} title={m.updateDismiss} onClick={() => updates.dismiss()}>
        <Glyph icon={glyphs.close} />
      </button>
    </div>
  );
}
