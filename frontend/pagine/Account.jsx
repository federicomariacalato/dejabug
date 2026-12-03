import { CancellaAccount } from "@/components/account/CancellaAccount";
import { DatiUtente } from "@/components/account/DatiUtente";

export default function Account() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-heading text-3xl font-bold">Il tuo account</h1>
      <DatiUtente />
      <CancellaAccount />
    </div>
  );
}
