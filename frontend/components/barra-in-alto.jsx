import { RiAddLine } from "@remixicon/react";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import mascotte from "@/public/mascotte.png";

export function BarraInAlto() {
  return (
    <header className="sticky top-0 z-20 flex h-(--altezza-barra) items-center gap-3 border-b bg-background px-4">
      <Link href="/" className="flex items-center gap-2 font-heading text-lg font-bold">
        <Image src={mascotte} alt="" width={32} height={32} className="[image-rendering:pixelated]" />
        DejaBug
      </Link>
      <div className="flex-1" />
      <Link href="/bug/nuovo" className={buttonVariants({ size: "lg" })}>
        <RiAddLine />
        Nuovo bug
      </Link>
    </header>
  );
}
