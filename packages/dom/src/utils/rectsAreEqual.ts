import type {ClientRectObject} from '@floating-ui/core';

/**
 * @ensures same: !result || a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
 * @ensures different: result || a.x !== b.x || a.y !== b.y || a.width !== b.width || a.height !== b.height
 */
export function rectsAreEqual(
  a: ClientRectObject,
  b: ClientRectObject,
): boolean {
  return (
    a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
  );
}
