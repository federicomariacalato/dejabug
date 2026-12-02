"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useRouter } from "next/navigation";
import { useState } from "react";

function erroreDelClient(errore) {
  return errore?.stato >= 400 && errore?.stato < 500;
}

export function FornitoreQuery({ children }) {
  const router = useRouter();
  const [queryClient] = useState(() => {
    const quandoErrore = (errore) => {
      if (errore?.stato === 401 && window.location.pathname !== "/accesso") {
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

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools />
    </QueryClientProvider>
  );
}
