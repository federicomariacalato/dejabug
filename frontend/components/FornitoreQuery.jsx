"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SessioneScaduta } from "@/components/accesso/SessioneScaduta";

function erroreDelClient(errore) {
  return errore?.stato >= 400 && errore?.stato < 500;
}

export function FornitoreQuery({ children }) {
  const router = useRouter();
  const [emailScaduta, setEmailScaduta] = useState(null);
  const [queryClient] = useState(() => {
    const quandoErrore = (errore) => {
      if (errore?.stato !== 401 || window.location.pathname === "/accesso") {
        return;
      }
      const io = queryClient.getQueryData(["io"]);
      if (io) {
        setEmailScaduta(io.email);
      } else {
        queryClient.clear();
        router.replace("/accesso");
      }
    };
    const queryClient = new QueryClient({
      queryCache: new QueryCache({ onError: quandoErrore }),
      mutationCache: new MutationCache({ onError: quandoErrore }),
      defaultOptions: {
        queries: {
          retry: (tentativi, errore) => !erroreDelClient(errore) && tentativi < 2,
        },
      },
    });
    return queryClient;
  });

  function rientrato() {
    setEmailScaduta(null);
    queryClient.invalidateQueries();
  }

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {emailScaduta && <SessioneScaduta email={emailScaduta} rientrato={rientrato} />}
      <ReactQueryDevtools />
    </QueryClientProvider>
  );
}
