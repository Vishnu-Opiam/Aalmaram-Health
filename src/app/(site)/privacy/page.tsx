import type { Metadata } from "next";
import { frame } from "@/components/site/blocks";
import { contactEmail } from "@/lib/env";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Privacy notice",
  robots: { index: false },
};

/** Holding page: the final text is being prepared (PROGRESS.md Blockers). Makes no compliance claims. */
export default function PrivacyPage() {
  const email = contactEmail();
  return (
    <div className={cn(frame, "pb-28 pt-36 md:pt-44")}>
      <h1 className="site-head text-[clamp(2.4rem,1.4rem+3.6vw,4.75rem)]">Privacy notice</h1>
      <p className="site-lead mt-8 max-w-[40rem]">Our full privacy notice is being prepared and will be published here.</p>
      <p className="mt-6 max-w-[40rem] leading-relaxed text-night-muted">
        We use the details you send us only to reply to you and to arrange what you ask for. We do not ask for medical records through this website.
        {email && (
          <>
            {" "}Questions in the meantime: <a href={`mailto:${email}`} className="underline underline-offset-4">{email}</a>.
          </>
        )}
      </p>
    </div>
  );
}
