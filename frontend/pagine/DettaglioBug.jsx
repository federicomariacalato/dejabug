"use client";

import { RiErrorWarningLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SchedaBug } from "@/components/bug/SchedaBug";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

export default function DettaglioBug() {
  const { id } = useParams();
  const bug = useQuery({ queryKey: ["bug", id], queryFn: () => richiesta(`/bug/${id}`) });

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Percorso" className="text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          I miei bug
        </Link>
        <span aria-hidden="true"> / </span>
        <span>Dettaglio</span>
      </nav>
      {bug.isPending && <Skeleton className="h-96 w-full" />}
      {bug.isError && (
        <Alert variant="destructive">
          <RiErrorWarningLine />
          <AlertDescription>
            {bug.error.stato === 404 ? "Questo bug non esiste, oppure non è tuo e non è pubblico." : bug.error.message}
          </AlertDescription>
        </Alert>
      )}
      {bug.isSuccess && <SchedaBug bug={bug.data} />}
    </div>
  );
}
