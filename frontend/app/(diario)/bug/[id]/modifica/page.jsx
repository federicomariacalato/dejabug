"use client";

import { RiErrorWarningLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { FormBug } from "@/components/form-bug";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

function Contenuto() {
  const { id } = useParams();
  const { bfcacheId } = useRouter();
  const bug = useQuery({ queryKey: ["bug", id], queryFn: () => richiesta(`/bug/${id}`) });

  if (bug.isPending) {
    return <Skeleton className="h-96 w-full" />;
  }
  if (!bug.data?.mio) {
    return (
      <Alert variant="destructive">
        <RiErrorWarningLine />
        <AlertDescription>
          {bug.isError && bug.error.stato !== 404
            ? bug.error.message
            : "Puoi modificare solo i tuoi bug."}
        </AlertDescription>
      </Alert>
    );
  }
  return <FormBug key={bfcacheId} bug={bug.data} />;
}

export default function PaginaModificaBug() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-heading text-3xl font-bold">Modifica il bug</h1>
      <Contenuto />
    </div>
  );
}
