import type { Metadata } from "next";
import { frame } from "@/components/site/blocks";
import { contactEmail } from "@/lib/env";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Terms",
  robots: { index: false },
};

/** Holding page: the final text is being prepared (PROGRESS.md Blockers). Makes no compliance claims. */
export default function TermsPage() {
  const email = contactEmail();
  return (
    <div className={cn(frame, "pb-28 pt-36 md:pt-44")}>
      <h1 className="site-head text-[clamp(2.4rem,1.4rem+3.6vw,4.75rem)]">Terms</h1>
      <p className="site-lead mt-8 max-w-[40rem]">Our full terms are being prepared and will be published here.</p>
      <p className="mt-6 max-w-[40rem] leading-relaxed text-night-muted">
        Nothing is booked or paid for through this website. Terms for a trip are agreed with you in writing before anything is booked.
        {email && (
          <>
            {" "}Questions in the meantime: <a href={`mailto:${email}`} className="underline underline-offset-4">{email}</a>.
          </>
        )}
      </p>
    </div>
  );
}
