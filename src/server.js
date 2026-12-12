import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { drawWinner } from "./circle.js";

const port = process.env.PORT || 8787;
const reportPath = new URL("../demo-report.json", import.meta.url);
const indexPath = new URL("../public/index.html", import.meta.url);

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/report") {
    res.writeHead(existsSync(reportPath) ? 200 : 404, { "content-type": "application/json" });
    return res.end(existsSync(reportPath) ? readFileSync(reportPath) : JSON.stringify({ error: "run npm run demo first" }));
  }
  if (url.pathname === "/api/verify") {
    // Anyone can audit a draw: /api/verify?circleId=&round=1&ledgerHash=&members=GA,GB,GC
    try {
      const out = drawWinner({
        circleId: url.searchParams.get("circleId"),
        round: Number(url.searchParams.get("round") || 1),
        ledgerHash: url.searchParams.get("ledgerHash"),
        members: (url.searchParams.get("members") || "").split(",").filter(Boolean),
      });
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify(out, null, 2));
    } catch (e) {
      res.writeHead(400, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: e.message }));
    }
  }
  res.writeHead(200, { "content-type": "text/html" });
  res.end(readFileSync(indexPath));
}).listen(port, () => console.log(`OrbitArisan http://localhost:${port}`));
