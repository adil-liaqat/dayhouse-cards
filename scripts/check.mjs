// Fails when a private word (.private-words, not in git) or a private address is in a file that git would publish.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" })
  .split("\n")
  .filter(
    (f) => f && existsSync(f) && f !== "package-lock.json" && !/\.(png|jpe?g|gif|webp|woff2?)$/.test(f),
  );
const words = existsSync(".private-words")
  ? readFileSync(".private-words", "utf8")
      .split("\n")
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean)
  : [];
const ACCOUNT = "adil-liaqat"; // the public GitHub account of the project may be named
const address = /\b(192\.168|10\.\d{1,3})\.\d{1,3}\.\d{1,3}\b/;
let bad = 0;
for (const f of files) {
  readFileSync(f, "utf8")
    .split("\n")
    .forEach((line, i) => {
      const low = line.toLowerCase().replaceAll(ACCOUNT, "");
      const hit = words.find((w) => low.includes(w)) || (address.exec(line) || [])[0];
      if (hit) {
        bad++;
        console.error(`${f}:${i + 1} has "${hit}"`);
      }
    });
}
const hacs = JSON.parse(readFileSync("hacs.json", "utf8"));
if (!existsSync(`dist/${hacs.filename}`)) {
  bad++;
  console.error(`dist/${hacs.filename} is missing: run npm run build`);
}
console.log(bad ? `${bad} problem(s)` : `check: ${files.length} files clean`);
process.exit(bad ? 1 : 0);
