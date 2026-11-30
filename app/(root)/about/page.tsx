import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Coffee, Github, Globe, Youtube } from "lucide-react";
import markdownit from "markdown-it";
import sanitizeHtml from "sanitize-html";

import NewsCard from "@/components/news/NewsCard";
import ImageWithFallback from "@/components/shared/ImageWithFallback";
import { Button } from "@/components/ui/button";
import { getSessionWithRole } from "@/lib/admin";
import { absoluteUrl, siteConfig } from "@/lib/site";
import { getAbout, getOwnerLinks } from "@/sanity/lib/fetchers";
import { safeLink, supportLabel } from "@/lib/support";
import SupportCard from "@/components/shared/SupportCard";

const md = markdownit();

export async function generateMetadata(): Promise<Metadata> {
  const { owner } = await getAbout();
  const name = owner?.name ?? owner?.username ?? siteConfig.name;
  const description =
    owner?.bio || `Who is behind ${siteConfig.name}, and what the site is for.`;

  return {
    title: `About ${name}`,
    description,
    alternates: { canonical: absoluteUrl("/about") },
    openGraph: {
      type: "profile",
      title: `About ${name}`,
      description,
      url: absoluteUrl("/about"),
      siteName: siteConfig.name,
      images: owner?.image ? [owner.image] : undefined,
    },
  };
}

const AboutPage = async () => {
  const [{ owner, vlogCount, projectCount, latest }, { isAdmin }, links] = await Promise.all([
    getAbout(),
    getSessionWithRole(),
    getOwnerLinks(),
  ]);

  const name = owner?.name ?? owner?.username ?? siteConfig.name;
  const aboutHtml = owner?.about ? sanitizeHtml(md.render(owner.about)) : "";
  const youtube = safeLink(owner?.youtubeUrl);
  // Includes the default from lib/site.ts when the Studio field is empty.
  const website = links.portfolioUrl;
  const support = links.supportUrl;
  const hasQr = Boolean(links.supportQrUrl);

  const stats = [
    { label: vlogCount === 1 ? "Vlog" : "Vlogs", value: vlogCount, href: "/?kind=vlog" },
    { label: projectCount === 1 ? "Project" : "Projects", value: projectCount, href: "/?kind=project" },
  ];

  return (
    <>
      <section className="page-header">
        <div className="profile-head">
          <ImageWithFallback
            src={owner?.image}
            variant="avatar"
            alt=""
            width={96}
            height={96}
            className="profile_image size-16 sm:size-24"
            priority
          />
          <div className="min-w-0">
            <p className="tag">About</p>
            <h1 className="heading">{name}</h1>
            {owner?.bio && <p className="sub-heading">{owner.bio}</p>}
          </div>
        </div>

        {(owner?.username || youtube || website || support || hasQr) && (
          <div className="mt-6 flex flex-wrap gap-2">
            {owner?.username && (
              <Button asChild variant="outline" size="sm">
                <a
                  href={`https://github.com/${encodeURIComponent(owner.username)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Github aria-hidden="true" />
                  GitHub
                </a>
              </Button>
            )}
            {youtube && (
              <Button asChild variant="outline" size="sm">
                <a href={youtube} target="_blank" rel="noopener noreferrer">
                  <Youtube aria-hidden="true" />
                  YouTube
                </a>
              </Button>
            )}
            {website && (
              <Button asChild variant="outline" size="sm">
                <a href={website} target="_blank" rel="noopener noreferrer">
                  <Globe aria-hidden="true" />
                  Portfolio
                </a>
              </Button>
            )}
            {support ? (
              <Button asChild size="sm">
                <a href={support} target="_blank" rel="noopener noreferrer sponsored">
                  <Coffee aria-hidden="true" />
                  {supportLabel(support)}
                </a>
              </Button>
            ) : (
              hasQr && (
                <Button asChild size="sm">
                  <a href="#support">
                    <Coffee aria-hidden="true" />
                    Buy me a coffee
                  </a>
                </Button>
              )
            )}
          </div>
        )}
      </section>

      <section className="section_container">
        <div className="about-layout">
          <div className="min-w-0">
            {aboutHtml ? (
              <div
                className="prose sm:prose-lg max-w-none dark:prose-invert font-work-sans break-words
                           prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-black
                           prose-p:leading-[1.75]
                           prose-a:text-secondary prose-a:font-medium prose-a:underline-offset-4
                           !text-black/85 prose-strong:text-black"
                dangerouslySetInnerHTML={{ __html: aboutHtml }}
              />
            ) : (
              <p className="text-[17px] leading-relaxed text-black-100">
                This is where I share vlogs of what I am up to and write-ups of
                the projects I build.
              </p>
            )}

            {/* Only the owner sees this. It is the one piece of the page that
                is edited in the Studio rather than on the site. */}
            {isAdmin && (!aboutHtml || (!support && !hasQr)) && (
              <p className="form-hint mt-4">
                Only you can see this note. Still to set up in the{" "}
                <Link href="/studio" className="font-semibold text-secondary underline underline-offset-4">
                  Studio
                </Link>{" "}
                under Authors → your profile:{" "}
                {[
                  !aboutHtml && "your About me text",
                  !support && !hasQr && "your Support QR code (or a Support link)",
                ]
                  .filter(Boolean)
                  .join(", ")}
                .
              </p>
            )}

            <SupportCard id="support" className="mt-8 scroll-mt-24" />
          </div>

          <ul className="about-stats">
            {stats.map((stat) => (
              <li key={stat.label}>
                <Link href={stat.href} className="about-stat">
                  <span className="about-stat_value">{stat.value}</span>
                  <span className="about-stat_label">{stat.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {latest.length > 0 && (
        <div className="more-stories">
          <section className="section_container" aria-labelledby="about-latest-heading">
            <div className="list-head">
              <h2 id="about-latest-heading" className="text-30-bold">
                Latest
              </h2>
              <Link href="/" className="back-link !mb-0">
                See everything
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <ul className="mt-6 card_grid">
              {latest.map((post) => (
                <NewsCard key={post._id} post={post} />
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
};

export default AboutPage;
