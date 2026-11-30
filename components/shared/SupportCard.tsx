import { Coffee } from "lucide-react";

import SupportQr from "@/components/shared/SupportQr";
import { Button } from "@/components/ui/button";
import { supportLabel } from "@/lib/support";
import { getOwnerLinks } from "@/sanity/lib/fetchers";

/**
 * A quiet invitation to support the site, shown at the end of a post and on
 * the About page. Support can be a link (Buy Me a Coffee, Ko-fi…), a QR code
 * to scan, or both. Renders nothing until one of them has been set.
 *
 * It sits after the content on purpose. A reader who has just finished
 * something useful is the one person this is relevant to; a banner across the
 * top would be an advert shown to everyone before they have read a word.
 */
const SupportCard = async ({ className, id }: { className?: string; id?: string }) => {
  const { supportUrl, supportNote, supportQrUrl, supportQrCaption } = await getOwnerLinks();
  if (!supportUrl && !supportQrUrl) return null;

  return (
    <aside
      id={id}
      className={`support-card ${className ?? ""}`}
      aria-label="Support this site"
    >
      <span className="support-card_icon" aria-hidden="true">
        <Coffee className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-black">Enjoyed this?</p>
        <p className="mt-0.5 text-sm leading-relaxed text-black-100">
          {supportNote ??
            (supportQrUrl
              ? "If it was useful, you can buy me a coffee. Scan the code with your payment app."
              : "If it was useful, you can support my work. It helps me keep making vlogs and writing up what I build.")}
        </p>
        {supportUrl && (
          <Button asChild size="sm" className="mt-3">
            {/* "sponsored" tells search engines this is a paid/monetary link. */}
            <a href={supportUrl} target="_blank" rel="noopener noreferrer sponsored">
              {supportLabel(supportUrl)}
            </a>
          </Button>
        )}
      </div>
      {supportQrUrl && <SupportQr src={supportQrUrl} caption={supportQrCaption} />}
    </aside>
  );
};

export default SupportCard;
