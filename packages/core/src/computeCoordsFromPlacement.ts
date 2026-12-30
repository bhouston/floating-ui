import type {Coords, ElementRects, Placement, Side} from '@floating-ui/utils';
import {getAlignment, getSide} from '@floating-ui/utils';

/**
 * Moves a centered coordinate to the start or end edge.
 * @ensures direction: !Number.isFinite(center) || !(shift >= 0) || (isStart ? result <= center : result >= center)
 * @ensures moved: Object.is(result, isStart ? center - shift : center + shift)
 */
function alignCoord(center: number, shift: number, isStart: boolean): number {
  if (isStart) {
    return center - shift;
  }
  return center + shift;
}

/**
 * @ensures top: side !== 'top' || Object.is(result.y, reference.y - floating.height)
 * @ensures bottom: side !== 'bottom' || Object.is(result.y, reference.y + reference.height)
 * @ensures left: side !== 'left' || Object.is(result.x, reference.x - floating.width)
 * @ensures right: side !== 'right' || Object.is(result.x, reference.x + reference.width)
 * @ensures centeredX: side === 'left' || side === 'right' || Object.is(result.x, reference.x + reference.width / 2 - floating.width / 2)
 * @ensures centeredY: side === 'top' || side === 'bottom' || Object.is(result.y, reference.y + reference.height / 2 - floating.height / 2)
 */
function centerOnSide({reference, floating}: ElementRects, side: Side): Coords {
  const x = reference.x + reference.width / 2 - floating.width / 2;
  const y = reference.y + reference.height / 2 - floating.height / 2;

  switch (side) {
    case 'top':
      return {x, y: reference.y - floating.height};
    case 'bottom':
      return {x, y: reference.y + reference.height};
    case 'left':
      return {x: reference.x - floating.width, y};
    default:
      return {x: reference.x + reference.width, y};
  }
}

/**
 * @ensures above: !placement.startsWith('top') || Object.is(result.y, rects.reference.y - rects.floating.height)
 * @ensures below: !placement.startsWith('bottom') || Object.is(result.y, rects.reference.y + rects.reference.height)
 * @ensures before: !placement.startsWith('left') || Object.is(result.x, rects.reference.x - rects.floating.width)
 * @ensures after: !placement.startsWith('right') || Object.is(result.x, rects.reference.x + rects.reference.width)
 */
export function computeCoordsFromPlacement(
  rects: ElementRects,
  placement: Placement,
  rtl?: boolean,
): Coords {
  const {reference, floating} = rects;
  const side = getSide(placement);
  const alignment = getAlignment(placement);
  /**
   * @assert !placement.startsWith('top') || side === 'top'
   * @assert !placement.startsWith('bottom') || side === 'bottom'
   * @assert !placement.startsWith('left') || side === 'left'
   * @assert !placement.startsWith('right') || side === 'right'
   */
  const {x, y} = centerOnSide(rects, side);

  if (!alignment) {
    return {x, y};
  }

  const isStart = alignment === 'start';

  if (side === 'top' || side === 'bottom') {
    const shiftX = reference.width / 2 - floating.width / 2;
    return {x: alignCoord(x, shiftX, isStart !== !!rtl), y};
  }

  const shiftY = reference.height / 2 - floating.height / 2;
  return {x, y: alignCoord(y, shiftY, isStart)};
}
