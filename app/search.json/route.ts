import { directory } from "@/components/data";
export const dynamic = "force-static";
export function GET() {
  return Response.json(directory);
}
