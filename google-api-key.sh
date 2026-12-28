#!/usr/bin/env bash
# Saves the Google Gemini API key to config.local.json (gitignored).
# Usage: ./google-api-key.sh "<key>"
set -euo pipefail

if [[ $# -ne 1 || -z "${1//[[:space:]]/}" ]]; then
  echo "Usage: $0 \"<key>\"" >&2
  exit 1
fi

cd "$(dirname "${BASH_SOURCE[0]}")"

# Other settings in an existing config are kept; an unparsable one is left untouched.
printf '%s' "$1" | node -e '
  const fs = require("node:fs");
  const path = "config.local.json";
  let config = {};
  if (fs.existsSync(path)) {
    try {
      config = JSON.parse(fs.readFileSync(path, "utf8"));
    } catch {
      config = null;
    }
    if (typeof config !== "object" || config === null || Array.isArray(config)) {
      console.error(`${path} is not a valid JSON object; fix or remove it first.`);
      process.exit(1);
    }
  }
  config.geminiApiKey = fs.readFileSync(0, "utf8").trim();
  fs.writeFileSync(path, JSON.stringify(config, null, 2) + "\n", { mode: 0o600 });
  fs.chmodSync(path, 0o600);
'

echo "Saved Gemini API key to config.local.json"
