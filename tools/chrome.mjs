// Finds Playwright in this folder or among the global packages, and starts a real Chrome.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
let pw;
try { pw = await import("playwright"); } catch { pw = createRequire(execSync("npm root -g", { encoding: "utf8" }).trim() + "/")("playwright"); }
export const launch = () => (pw.chromium ?? pw.default.chromium).launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
