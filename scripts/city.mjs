// Draws the public contribution calendar as a small city. Uses only day counts, never repository names.
import { readFileSync, writeFileSync } from "node:fs";
const login = "PSDMithsuka";
const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount weekday}}}}}}`;
async function load() {
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], "utf8"));
  const res = await fetch("https://api.github.com/graphql", { method: "POST", headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "user-agent": "contribution-city" }, body: JSON.stringify({ query, variables: { login } }) });
  const json = await res.json();
  if (!json.data?.user) throw new Error("No calendar: " + JSON.stringify(json.errors ?? json));
  return json;
}
const cal = (await load()).data.user.contributionsCollection.contributionCalendar;
const WEEKS = 12;
const weeks = cal.weeks.slice(-WEEKS), total = weeks.flatMap((w) => w.contributionDays).reduce((a, d) => a + d.contributionCount, 0);
const max = Math.max(1, ...weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));
const pal = [["#131b3d", "#0e1531", "#0a1027"], ["#3f7bd6", "#2b57a3", "#1d3d78"], ["#4be3ff", "#2a9dc4", "#1b6f91"], ["#a97dff", "#7450c9", "#523694"], ["#ff7ab8", "#cc4585", "#942c60"]];
const W = [41, 14.5], D = [-37, 15], ox = 362, oy = 176;
const p = (a) => a.map((v) => +v.toFixed(1)).join(" ");
let towers = "";
weeks.forEach((week, w) => {
  for (const { contributionCount: n, weekday: d } of week.contributionDays) {
    const x = ox + w * W[0] + d * D[0], y = oy + w * W[1] + d * D[1], k = Math.sqrt(n / max), h = n ? 14 + k * 122 : 3, c = pal[n ? Math.min(4, 1 + Math.floor(k * 4)) : 0];
    const wx = W[0] * .8, wy = W[1] * .8, dx = D[0] * .8, dy = D[1] * .8, t = (w * .12 + d * .05).toFixed(2);
    const faces = `<path fill="${c[1]}" d="M${p([dx, dy])}L${p([dx + wx, dy + wy])} ${p([dx + wx, dy + wy - h])} ${p([dx, dy - h])}Z"/><path fill="${c[2]}" d="M${p([wx, wy])}L${p([dx + wx, dy + wy])} ${p([dx + wx, dy + wy - h])} ${p([wx, wy - h])}Z"/><path${n ? ` class="t" style="animation-delay:${(4 + w * .22 + d * .06).toFixed(2)}s"` : ""} fill="${c[0]}" d="M0 ${-h.toFixed(1)}L${p([wx, wy - h])} ${p([dx + wx, dy + wy - h])} ${p([dx, dy - h])}Z"/>`;
    towers += `<g transform="translate(${p([x, y])})">${n ? `<g class="b" style="animation-delay:${t}s">${faces}</g>` : faces}</g>`;
  }
});
const nf = total.toLocaleString("en-GB"), label = `${nf} contributions in the last ${WEEKS} weeks`;
const at = (w, d) => [ox + w * W[0] + d * D[0] - 2, oy + w * W[1] + d * D[1] - 2];
const road = (a, b, col, s, delay) => `<g class="car" style="offset-path:path('M${p(a)}L${p(b)}');animation-duration:${s}s;animation-delay:-${delay}s"><circle r="9" fill="${col}" opacity=".25"/><circle r="3.4" fill="${col}"/></g>`;
const roads = road(at(0, 7), at(WEEKS, 7), "#ffd98a", 7, 1) + road(at(WEEKS, 7), at(WEEKS, 0), "#ff7ab8", 5, 2) + road(at(WEEKS, 7), at(0, 7), "#4be3ff", 9, 5) + road(at(0, 0), at(0, 7), "#ffd98a", 6, 3);
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stars = Array.from({ length: 42 }, () => `<circle class="s" cx="${(480 + rnd() * 430).toFixed(0)}" cy="${(rnd() * 150).toFixed(0)}" r="${(.5 + rnd() * 1.1).toFixed(1)}" style="animation-delay:-${(rnd() * 5).toFixed(1)}s"/>`).join("");
const font = "'Segoe UI',system-ui,-apple-system,Helvetica,Arial,sans-serif";
writeFileSync("assets/city.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 470" role="img" aria-label="${label}, drawn as a city"><defs><clipPath id="c"><rect width="920" height="470" rx="16"/></clipPath><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0d1330"/><stop offset="1" stop-color="#070816"/></linearGradient><radialGradient id="gl"><stop stop-color="#8f5bff" stop-opacity=".34"/><stop offset="1" stop-color="#8f5bff" stop-opacity="0"/></radialGradient></defs><style>.s{fill:#cfe6ff;animation:tw 5s ease-in-out infinite}.b{animation:grow 22s cubic-bezier(.2,1.25,.3,1) infinite both}.t{animation:glow 6s linear infinite}.car{offset-rotate:0deg;animation:drive linear infinite}.x{font:800 72px ${font};fill:#fff}.y{font:600 29px ${font};fill:#a9b8de}@keyframes tw{50%{opacity:.15}}@keyframes grow{0%{transform:scaleY(0)}6%,95%{transform:none}100%{transform:scaleY(0)}}@keyframes glow{0%,12%,100%{fill-opacity:1}5%{fill:#fff}}@keyframes drive{0%{offset-distance:0%;opacity:0}8%,92%{opacity:1}100%{offset-distance:100%;opacity:0}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style><g clip-path="url(#c)"><rect width="920" height="470" fill="url(#bg)"/>${stars}<ellipse cx="500" cy="270" rx="470" ry="210" fill="url(#gl)"/>${towers}${roads}<text class="x" x="30" y="78">${nf}</text><text class="y" x="32" y="118">contributions in the last ${WEEKS} weeks</text></g></svg>\n`);
console.log(label);
