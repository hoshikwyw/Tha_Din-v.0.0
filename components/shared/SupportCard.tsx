import { Coffee } from "lucide-react";

import { Button } from "@/components/ui/button";
import { supportLabel } from "@/lib/support";
import { getOwnerLinks } from "@/sanity/lib/fetchers";

/**
 * A quiet invitation to support the site, shown at the end of a post and on
 * the About page. Renders nothing until a support link has been set.
 *
 * It sits after the content on purpose. A reader who has just finished
 * something useful is the one person this is relevant to; a banner across the
 * top would be an advert shown to everyone before they have read a word.
 */
const SupportCard = async ({ className }: { className?: string }) => {
  const { supportUrl, supportNote } = await getOwnerLinks();
  if (!supportUrl) return null;

  return (
    <aside className={`support-card ${className ?? ""}`} aria-label="Support this site">
      <span className="support-card_icon" aria-hidden="true">
        <Coffee className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-black">Enjoyed this?</p>
        <p className="mt-0.5 text-sm leading-relaxed text-black-100">
          {supportNote ??
            "If it was useful, you can support my work. It helps me keep making vlogs and writing up what I build."}
        </p>
      </div>
      <Button asChild size="sm" className="shrink-0">
        {/* "sponsored" tells search engines this is a paid/monetary link. */}
        <a href={supportUrl} target="_blank" rel="noopener noreferrer sponsored">
          {supportLabel(supportUrl)}
        </a>
      </Button>
    </aside>
  );
};

export default SupportCard;
