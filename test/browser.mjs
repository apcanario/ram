// Chromium for the proofs (test/data, test/front). The one of this version of playwright, or the one that is on the machine.
import { existsSync } from "node:fs";
import { chromium } from "playwright";

const HERE = "/opt/pw-browsers/chromium_headless_shell"; // the cloud sessions of this repo have a Chromium of another version there
const found = () => (existsSync(chromium.executablePath()) ? {} : existsSync(HERE) ? { executablePath: HERE } : { channel: "chrome" });

export const launch = (options = {}) => chromium.launch({ ...options, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : found()) });
export const launchIn = (dir, options = {}) => chromium.launchPersistentContext(dir, { ...options, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : found()) });
