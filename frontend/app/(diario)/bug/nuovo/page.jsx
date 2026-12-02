import { FormBug } from "@/components/form-bug";

export default function PaginaNuovoBug() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading text-3xl font-bold">Nuovo bug</h1>
        <p className="text-muted-foreground">Scrivilo appena l&apos;hai risolto, finché ricordi la causa.</p>
      </div>
      <FormBug />
    </div>
  );
}
