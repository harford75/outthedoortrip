import { NextRequest, NextResponse } from "next/server";

/* Live flight prices for Out The Door Trip.
   Proxies SerpApi's Google Flights engine so the API key stays server-side.
   Returns the cheapest live one-way total per airline (using the site's own
   company names) for the requested route/date/travelers. Any failure returns
   { live: false } and the page keeps its labelled estimates — live where
   possible, "estimate" written where not.
   Responses are cached at the edge (s-maxage) and in memory, so repeat
   searches for the same route+date+travelers don't spend the monthly
   search quota. */

const COMPANIES: Record<string, string> = {
  frontier: "Frontier Airlines",
  spirit: "Spirit Airlines",
  southwest: "Southwest Airlines",
  jetblue: "JetBlue",
  united: "United Airlines",
  american: "American Airlines",
  delta: "Delta Air Lines",
  // International airlines (Dec 24, 2026): foreign-country trips price
  // these carriers live, matched by name exactly like the domestic set.
  icelandair: "Icelandair",
  aerlingus: "Aer Lingus",
  play: "PLAY",
  norse: "Norse Atlantic Airways",
  tap: "TAP Air Portugal",
  british: "British Airways",
  virgin: "Virgin Atlantic",
  lufthansa: "Lufthansa",
  airfrance: "Air France",
  klm: "KLM",
  iberia: "Iberia",
  ita: "ITA Airways",
  turkish: "Turkish Airlines",
  aircanada: "Air Canada",
  westjet: "WestJet",
  aeromexico: "Aeromexico",
  volaris: "Volaris",
  emirates: "Emirates",
  qatar: "Qatar Airways",
  swiss: "Swiss",
  austrian: "Austrian Airlines",
  sas: "SAS",
  finnair: "Finnair",
  lot: "LOT Polish Airlines",
  ana: "ANA",
  jal: "Japan Airlines",
  korean: "Korean Air",
  cathay: "Cathay Pacific",
  singapore: "Singapore Airlines",
  qantas: "Qantas",
  etihad: "Etihad Airways",
  copa: "Copa Airlines",
  avianca: "Avianca",
  latam: "LATAM Airlines",
};

function norm(name: string): string {
  return name
    .toLowerCase()
    .replace(/air lines/g, "")
    .replace(/airlines/g, "")
    .replace(/[^a-z]/g, "");
}
const BY_NORM: Record<string, string> = {};
for (const key of Object.keys(COMPANIES)) BY_NORM[norm(COMPANIES[key])] = COMPANIES[key];
BY_NORM[norm("Delta")] = "Delta Air Lines";
BY_NORM[norm("TAP Portugal")] = "TAP Air Portugal";
BY_NORM[norm("Norse Atlantic")] = "Norse Atlantic Airways";
BY_NORM[norm("All Nippon Airways")] = "ANA";
BY_NORM[norm("Scandinavian Airlines")] = "SAS";
BY_NORM[norm("LOT")] = "LOT Polish Airlines";

type Hit = { total: number; stops: number; duration: number };
const mem = new Map<string, { at: number; body: unknown }>();
const OK_TTL = 30 * 60 * 1000;
const FAIL_TTL = 60 * 1000;

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const from = (sp.get("from") || "").toUpperCase();
  const to = (sp.get("to") || "").toUpperCase();
  const date = sp.get("date") || "";
  const travelers = Math.min(6, Math.max(1, parseInt(sp.get("travelers") || "1", 10) || 1));
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ live: false, reason: "bad_request" });
  }
  const key = process.env.SERPAPI_API_KEY;
  if (!key) return NextResponse.json({ live: false, reason: "not_configured" });

  const ck = from + "|" + to + "|" + date + "|" + travelers;
  const cached = mem.get(ck);
  if (cached && Date.now() - cached.at < OK_TTL) {
    return NextResponse.json(cached.body, {
      headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
    });
  }

  try {
    const u = new URL("https://serpapi.com/search.json");
    u.searchParams.set("engine", "google_flights");
    u.searchParams.set("departure_id", from);
    u.searchParams.set("arrival_id", to);
    u.searchParams.set("outbound_date", date);
    u.searchParams.set("type", "2"); /* one way */
    u.searchParams.set("adults", String(travelers));
    u.searchParams.set("currency", "USD");
    u.searchParams.set("hl", "en");
    u.searchParams.set("gl", "us");
    u.searchParams.set("api_key", key);
    const res = await fetch(u.toString(), { headers: { Accept: "application/json" } });
    const json = await res.json();
    if (!res.ok || json.error) {
      /* Remember the failure briefly so a down feed isn't hammered. */
      mem.set(ck, { at: Date.now() - OK_TTL + FAIL_TTL, body: { live: false } });
      return NextResponse.json({ live: false, reason: "upstream" });
    }
    const byCompany: Record<string, Hit> = {};
    const lists = [...(json.best_flights || []), ...(json.other_flights || [])];
    for (const it of lists) {
      const legs = it.flights || [];
      if (!legs.length || typeof it.price !== "number") continue;
      const company = BY_NORM[norm(legs[0].airline || "")];
      if (!company) continue;
      const stops = Array.isArray(it.layovers) ? it.layovers.length : Math.max(0, legs.length - 1);
      const hit: Hit = { total: it.price, stops, duration: it.total_duration || 0 };
      if (!byCompany[company] || hit.total < byCompany[company].total) byCompany[company] = hit;
    }
    const body = {
      live: Object.keys(byCompany).length > 0,
      byCompany,
      fetchedAt: new Date().toISOString(),
    };
    mem.set(ck, { at: Date.now(), body });
    return NextResponse.json(body, {
      headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
    });
  } catch {
    return NextResponse.json({ live: false, reason: "fetch_failed" });
  }
}
