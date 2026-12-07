/** BLUEPRINT 5.3 chapter window: places within one chapter of the current one are mounted. */
export const PLACE_WINDOW = 1;

export function inPlaceWindow(chapterIndex: number, current: number): boolean {
  return Math.abs(chapterIndex - current) <= PLACE_WINDOW;
}
