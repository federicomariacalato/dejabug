import { RiRepeatLine } from "@remixicon/react";
import Link from "next/link";
import { BadgeBug } from "@/components/bug/BadgeBug";

const formatoData = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric" });

export function RigaBug({ bug }) {
  return (
    <li className="border-b">
      <Link href={`/bug/${bug.id}`} className="flex items-start gap-6 px-1 py-4 hover:bg-muted/50">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate font-medium">{bug.titolo}</span>
          <span className="truncate text-sm text-muted-foreground">{bug.causa}</span>
          <BadgeBug bug={bug} />
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5 text-sm text-muted-foreground">
          <span className="flex items-center gap-1 font-medium text-foreground" title="Volte che ti è ricapitato">
            <RiRepeatLine className="size-4" aria-hidden="true" />
            {bug.ripetizioni}
          </span>
          <span>{formatoData.format(new Date(bug.creato_il))}</span>
        </div>
      </Link>
    </li>
  );
}
