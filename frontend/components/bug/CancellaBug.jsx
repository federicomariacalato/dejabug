"use client";

import { RiDeleteBinLine } from "@remixicon/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { richiesta } from "@/lib/richiesta";

export function CancellaBug({ bug }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [aperta, setAperta] = useState(false);
  const cancella = useMutation({
    mutationFn: () => richiesta(`/bug/${bug.id}`, { metodo: "DELETE" }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["bug", String(bug.id)] });
      queryClient.invalidateQueries({ queryKey: ["bug"] });
      router.push("/");
    },
  });

  return (
    <>
      <Button variant="destructive" size="lg" onClick={() => setAperta(true)}>
        <RiDeleteBinLine />
        Cancella
      </Button>
      <AlertDialog open={aperta} onOpenChange={setAperta}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancellare questo bug?</AlertDialogTitle>
            <AlertDialogDescription>
              Spariscono anche le sue ripetizioni. Non si può annullare.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {cancella.isError && <p className="text-sm text-destructive">{cancella.error.message}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel>Tienilo</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => cancella.mutate()} disabled={cancella.isPending}>
              {cancella.isPending ? "Cancellazione…" : "Cancella il bug"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
