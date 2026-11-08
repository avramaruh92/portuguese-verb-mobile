export interface RevealScrollInput {
  scrollY: number;
  viewportH: number;
  blockY: number;
  blockH: number;
}

const EPSILON_PX = 1;

// D-15 / EXMP-05: scroll just enough to reveal the verdict + example block.
// Never pin the verdict to the top when the block fits, never scroll to end.
// viewportH is the ScrollView's own height, which already excludes the pinned
// footer (a sibling outside the ScrollView). Max-clamp is left to native scrollTo.
export function computeRevealScrollY(input: RevealScrollInput): number | null {
  const { scrollY, viewportH, blockY, blockH } = input;
  const blockBottom = blockY + blockH;
  const windowBottom = scrollY + viewportH;
  let target = scrollY;
  if (blockH > viewportH) {
    target = blockY;
  } else if (blockBottom > windowBottom) {
    target = blockBottom - viewportH;
  } else if (blockY < scrollY) {
    target = blockY;
  }
  target = Math.max(0, target);
  return Math.abs(target - scrollY) < EPSILON_PX ? null : target;
}
