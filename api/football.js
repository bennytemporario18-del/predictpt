export default async function handler(req, res) {
    try {
      // CORS (para funcionar em browsers)
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  
      if (req.method === "OPTIONS") {
        return res.status(204).end();
      }
  
      const endpoint = req.query.endpoint;
      if (!endpoint) {
        return res.status(400).json({ error: true, message: "Missing ?endpoint=" });
      }
  
      const API_KEY = process.env.FOOTBALL_DATA_KEY;
      if (!API_KEY) {
        return res.status(500).json({
          error: true,
          message: "Missing env var FOOTBALL_DATA_KEY in Vercel project settings"
        });
      }
  
      const base = "https://api.football-data.org/v4/";
      const url = base + String(endpoint).replace(/^\//, "");
  
      const r = await fetch(url, {
        headers: {
          "X-Auth-Token": API_KEY
        }
      });
  
      const text = await r.text();
  
      // Tenta JSON, senão devolve texto cru
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        data = { raw: text };
      }
  
      return res.status(r.status).json(data);
    } catch (e) {
      return res.status(500).json({ error: true, message: String(e?.message || e) });
    }
  }