// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/shared/states";

export default function GalatHalaman({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl py-16">
      <ErrorState aksi={<Button onClick={reset}>Coba lagi</Button>} />
    </div>
  );
}
