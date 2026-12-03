import { RiGlobalLine } from "@remixicon/react";
import { Badge } from "@/components/ui/badge";

export function BadgeBug({ bug }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {bug.tipo_errore && <Badge variant="destructive">{bug.tipo_errore}</Badge>}
      {bug.tecnologie.map((tecnologia) => (
        <Badge key={tecnologia} variant="secondary">
          {tecnologia}
        </Badge>
      ))}
      {bug.pubblico && (
        <Badge variant="outline">
          <RiGlobalLine aria-hidden="true" />
          {bug.mio ? "pubblico" : `pubblico · ${bug.autore}`}
        </Badge>
      )}
    </div>
  );
}
