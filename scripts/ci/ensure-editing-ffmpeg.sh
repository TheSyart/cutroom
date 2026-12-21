#!/usr/bin/env bash
set -euo pipefail

# Some Homebrew FFmpeg builds omit the libass subtitles filter.
has_subtitles() {
  ffmpeg -hide_banner -filters 2>/dev/null | grep -E '[[:space:]]subtitles[[:space:]]' >/dev/null
}

# Intel runners otherwise build the entire Homebrew dependency tree from
# source. Use the static macOS builds linked by https://ffmpeg.org/download.html
# only for tests. To update the pins, verify both ZIP signatures against
# Evermeet key 20F6EA3E0CFD6B4C53447A73476C4B611A660874 before hashing.
install_intel_tool() {
  local tool="$1" expected="$2"
  local archive="$media_bin/$tool.zip"
  curl --fail --silent --show-error --location --retry 3 \
    --proto '=https' --proto-redir '=https' --connect-timeout 20 --max-time 180 \
    "https://evermeet.cx/ffmpeg/$tool-9.1.zip" > "$archive"
  if [[ "$(shasum -a 256 "$archive" | cut -d ' ' -f1)" != "$expected" ]]; then
    echo "$tool archive SHA-256 mismatch" >&2
    return 1
  fi
  unzip -p "$archive" "$tool" > "$media_bin/$tool"
  chmod 755 "$media_bin/$tool"
}

media_bin=''
if [[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_OS:-}" == macOS && "${RUNNER_ARCH:-}" == X64 ]]; then
  media_bin="$(mktemp -d "${RUNNER_TEMP:?}/cutroom-ffmpeg.XXXXXXXX")"
  install_intel_tool ffmpeg 9962f7b3c01af9ac89673c91df9ef998343a280ac0857c295e2d2a301820598a
  install_intel_tool ffprobe fe81b028c213d6387a5c6b315692b3ceddcd31eb6dae55bbcae257a862573918
  # The static build has no system fonts.conf. Prime the same font cache
  # used by the timestamped contact-sheet tests, outside the application.
  export FONTCONFIG_FILE="$media_bin/fonts.conf"
  mkdir "$media_bin/cache"
  cat > "$FONTCONFIG_FILE" <<EOF
<fontconfig>
  <dir>/System/Library/Fonts</dir>
  <cachedir>$media_bin/cache</cachedir>
</fontconfig>
EOF
  "$media_bin/ffmpeg" -v error -nostdin -f lavfi -i color=s=192x108:d=1 \
    -vf drawtext=text=00.000:fontcolor=white -frames:v 1 -f null -
  printf 'FONTCONFIG_FILE=%s\n' "$FONTCONFIG_FILE" >> "${GITHUB_ENV:?}"
elif ! command -v ffprobe >/dev/null || ! has_subtitles; then
  brew install ffmpeg-full
  media_bin="$(brew --prefix ffmpeg-full)/bin"
fi
if [[ -n "$media_bin" ]]; then
  export PATH="$media_bin:$PATH"
fi

has_subtitles
ffmpeg -version
ffprobe -version
if [[ -n "$media_bin" && -n "${GITHUB_PATH:-}" ]]; then
  printf '%s\n' "$media_bin" >> "$GITHUB_PATH"
fi
