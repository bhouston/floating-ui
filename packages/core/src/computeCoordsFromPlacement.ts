import type {Coords, ElementRects, Placement, Side} from '@floating-ui/utils';
import {getAlignment, getSide} from '@floating-ui/utils';

/** Moves a centered coordinate to the start or end edge. */
function alignCoord(center: number, shift: number, isStart: boolean): number {
  if (isStart) {
    return center - shift;
  }
  return center + shift;
}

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

export function computeCoordsFromPlacement(
  rects: ElementRects,
  placement: Placement,
  rtl?: boolean,
): Coords {
  const {reference, floating} = rects;
  const side = getSide(placement);
  const alignment = getAlignment(placement);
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
