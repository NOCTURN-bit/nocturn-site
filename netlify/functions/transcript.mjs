// Fichier à placer dans le site Netlify : netlify/functions/transcript.mjs
// Variable d'environnement Netlify à créer : NOCTURN_TRANSCRIPT_KEY (même valeur que sur le bot).
import { getStore } from "@netlify/blobs";

const QUATRE_JOURS = 4 * 24 * 3600 * 1000;
const VALIDE = /^[A-Za-z0-9_-]{8,64}$/;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });

export default async (req) => {
  const store = getStore("transcripts");

  // Le bot envoie le transcript (POST), protégé par une clé secrète
  if (req.method === "POST") {
    if (req.headers.get("x-nocturn-key") !== process.env.NOCTURN_TRANSCRIPT_KEY)
      return json({ error: "unauthorized" }, 401);
    const data = await req.json();
    if (!data?.id || !VALIDE.test(data.id)) return json({ error: "bad id" }, 400);
    await store.setJSON(data.id, { ...data, _stocke: Date.now() });
    return json({ ok: true });
  }

  // Le visiteur ouvre le lien perso : /api/transcript?t=TOKEN
  if (req.method === "GET") {
    const t = new URL(req.url).searchParams.get("t") || "";
    if (!VALIDE.test(t)) return json({ error: "not found" }, 404);
    const d = await store.get(t, { type: "json" });
    if (!d || Date.now() - d._stocke > QUATRE_JOURS) return json({ error: "not found" }, 404);
    const { _stocke, ...transcript } = d;
    return json(transcript);
  }

  return json({ error: "method" }, 405);
};

export const config = { path: "/api/transcript" };
