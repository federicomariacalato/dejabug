import Image from "next/image";
import { ModuloAccesso } from "@/components/accesso/ModuloAccesso";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import mascotte from "@/public/mascotte.png";

export default function Accesso() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted px-4 py-12">
      <div className="flex flex-col items-center gap-2 text-center">
        <Image src={mascotte} alt="" width={128} height={128} preload className="[image-rendering:pixelated]" />
        <h1 className="font-heading text-3xl font-bold">DejaBug</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Il diario dei tuoi bug. Ritrovi causa e soluzione quando ti ricapitano.
        </p>
      </div>
      <Card className="w-full max-w-sm">
        <CardContent>
          <Tabs defaultValue="accedi">
            <TabsList className="w-full">
              <TabsTrigger value="accedi">Accedi</TabsTrigger>
              <TabsTrigger value="registrati">Registrati</TabsTrigger>
            </TabsList>
            <TabsContent value="accedi" className="pt-4">
              <ModuloAccesso />
            </TabsContent>
            <TabsContent value="registrati" className="pt-4">
              <ModuloAccesso registrazione />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  );
}
