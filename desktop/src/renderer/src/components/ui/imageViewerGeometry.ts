/** Pixel scale that fits the entire original inside the preview viewport. */
export function fitScale(
  width: number,
  height: number,
  availableWidth: number,
  availableHeight: number,
): number {
  return width > 0 && height > 0
    ? Math.min(availableWidth / width, availableHeight / height)
    : 1
}
