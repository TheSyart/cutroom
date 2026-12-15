// FFmpeg showinfo after settb=AVTB. Do not parse unrelated console lines.
export function frameClock(line: string) {
  const match = line.match(
    /^\[Parsed_showinfo_\d+ @ [^\]]+\]\s+n:\s*(\d+)\s+pts:\s*(-?\d+).*?\bduration:\s*(\d+)/,
  )

  return match
    ? {
        index: Number(match[1]),
        ptsUs: Number(match[2]),
        durationUs: Number(match[3]),
      }
    : undefined
}
