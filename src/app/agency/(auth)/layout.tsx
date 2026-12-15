/** Signed-out agency pages: a calm, centred card. */
export default function AgencyAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-serif text-2xl tracking-tight text-ink-900">Aal Care</p>
          <p className="mt-1 text-[13px] text-ink-500">For travel agencies</p>
        </div>
        <div className="rounded-lg border border-sand-200 bg-white p-6 shadow-[0_1px_2px_rgba(23,21,18,0.04)]">{children}</div>
      </div>
    </main>
  );
}
