import type { Metadata } from "next";
import { AppLink as Link } from "@/components/ui/primitives";
import { frame, Photo } from "@/components/site/blocks";
import { textLinkClass } from "@/components/site/nav";
import { PHOTOS } from "@/content/site/photos";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Thank you",
  robots: { index: false },
};

export default function PartnerThanksPage() {
  return (
    <div className={cn(frame, "grid gap-14 pb-28 pt-36 md:grid-cols-12 md:gap-x-6 md:pt-44")}>
      <div data-rise className="md:col-span-6">
        <h1 className="site-head text-[clamp(2.4rem,1.4rem+3.6vw,4.75rem)]">Thank you, we will be in touch</h1>
        <p className="site-lead mt-6">
          Your request has reached our team. We will email you to set up a short call, and we can send a sample report
          pack ahead of it.
        </p>
        <Link href="/for-travel-agencies" className={cn(textLinkClass, "mt-12")}>Back to For travel agencies</Link>
      </div>
      <Photo photo={PHOTOS.nets} sizes="(min-width: 768px) 40vw, 100vw" className="aspect-[4/5] md:col-span-5 md:col-start-8" />
    </div>
  );
}
