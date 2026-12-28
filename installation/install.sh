#!/bin/bash
# Sets up Sipic on this Mac. Safe to run again: finished steps are skipped or refreshed.
set -euo pipefail
cd "$(dirname "$0")/.."
say() { printf '\n%s\n' "$1"; }
[ "$(uname)" = Darwin ] || { echo "Sipic runs on macOS."; exit 1; }
find_tool() { for d in "$HOME/.local/bin" /opt/homebrew/bin /usr/local/bin; do [ -x "$d/$1" ] && { echo "$d/$1"; return; }; done; command -v "$1" || true; }
NODE=$(find_tool node); FFMPEG=$(find_tool ffmpeg); FFPROBE=$(find_tool ffprobe); PY=$(find_tool python3)
miss=""
[ -n "$NODE" ] && "$NODE" -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)' || miss="$miss node"
[ -n "$FFMPEG" ] && [ -n "$FFPROBE" ] || miss="$miss ffmpeg"
[ -n "$PY" ] && "$PY" -c 'import sys;sys.exit(0 if sys.version_info>=(3,10) else 1)' || miss="$miss python"
command -v swiftc >/dev/null || { echo "Apple's command line tools are needed. Run: xcode-select --install"; exit 1; }
[ -z "$miss" ] || { echo "Missing or too old:$miss. Install with Homebrew, then run this again:"; echo "  brew install$miss"; exit 1; }
say "1/6 Installing pinned packages"; PATH="$(dirname "$NODE"):$PATH" npm ci --no-audit --no-fund
say "2/6 Preparing the analysis environment"; [ -x .venv/bin/python ] || "$PY" -m venv .venv; .venv/bin/pip install -q --disable-pip-version-check -r installation/requirements.txt
say "3/6 Building the text reader"; mkdir -p video-analysis/bin; swiftc -O video-analysis/vision.swift -o video-analysis/bin/vision
say "4/6 Recording tool locations"; mkdir -p config; printf '{"node":"%s","ffmpeg":"%s","ffprobe":"%s"}\n' "$NODE" "$FFMPEG" "$FFPROBE" > config/runtime.json
say "5/6 Fetching the render browser and local voice models (about 600 MB the first time)"; "$NODE" installation/fetch.ts
# Exact word and beat timing needs PyTorch (about 2 GB), so it is a choice: installation/install.sh --exact
if [ "${1:-}" = --exact ]; then say "Installing exact word and beat timing"; [ -x .venv-sync/bin/python ] || "$PY" -m venv .venv-sync; .venv-sync/bin/pip install -q --disable-pip-version-check -r installation/requirements-sync.txt
  mkdir -p voice-engine/models/align; .venv-sync/bin/python -I -c 'import sys,torchaudio;torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H.get_model(dl_kwargs={"model_dir":sys.argv[1]})' "$PWD/voice-engine/models/align"; touch .venv-sync/ready; fi
say "6/6 Building the Claude extension"; "$NODE" integrations/claude/build.ts
"$NODE" installation/doctor.ts
say "Now connect Claude: open integrations/claude/sipic.mcpb and choose Install."
