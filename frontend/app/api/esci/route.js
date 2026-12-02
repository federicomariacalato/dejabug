import { cancellaToken } from "@/lib/sessione";

export async function POST() {
  await cancellaToken();
  return new Response(null, { status: 204 });
}
