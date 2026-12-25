// Was der Browser wissen darf: Adresse und öffentlicher Schlüssel der Datenbank. Geheime Schlüssel gehören nie hierher.
export function GET() {
  const e = process.env, url = e.SUPABASE_URL || e.NEXT_PUBLIC_SUPABASE_URL, key = e.SUPABASE_PUBLISHABLE_KEY || e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || e.SUPABASE_ANON_KEY || e.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Response.json({ url: url && key ? url : null, key: url && key ? key : null, ki: !!e.ANTHROPIC_API_KEY }, { headers: { 'cache-control': 'no-store' } });
}
