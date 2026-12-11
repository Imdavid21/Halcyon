import { NextResponse, type NextRequest } from "next/server";

// Coinbase stock tokens are for eligible holders outside the US. Block US requests at the edge.
export function proxy(req: NextRequest) {
  const country = req.headers.get("x-vercel-ip-country");
  if (country === "US") {
    return new NextResponse("Halcyon is not available to people in the United States.", { status: 451 });
  }
  return NextResponse.next();
}
export const config = { matcher: "/((?!_next|favicon.ico).*)" };
