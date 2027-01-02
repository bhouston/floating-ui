import type {Padding} from '@floating-ui/utils';
import {
  clamp,
  evaluate,
  getAlignment,
  getAlignmentAxis,
  getAxisLength,
  getPaddingObject,
  min,
} from '@floating-ui/utils';

import type {Derivable, Middleware} from '../types';

/**
 * Reduces a padding that would keep the arrow from being centered.
 * @ensures shrinks: !(result > padding)
 * @ensures small: !(padding <= clientSize / 2 - arrowSize / 2 - 1) || result === padding
 * @ensures limited: !(padding >= clientSize / 2 - arrowSize / 2 - 1) || result === clientSize / 2 - arrowSize / 2 - 1
 */
function getArrowPadding(
  padding: number,
  clientSize: number,
  arrowSize: number,
): number {
  return min(padding, clientSize / 2 - arrowSize / 2 - 1);
}

/**
 * Keeps the arrow inside the floating element.
 * @ensures inside: !(minPadding <= clientSize - arrowSize - maxPadding) || Number.isNaN(center) || minPadding <= result && result <= clientSize - arrowSize - maxPadding
 * @ensures centered: !(minPadding <= center && center <= clientSize - arrowSize - maxPadding) || result === center
 */
function getArrowOffset(
  center: number,
  clientSize: number,
  arrowSize: number,
  minPadding: number,
  maxPadding: number,
): number {
  return clamp(minPadding, center, clientSize - arrowSize - maxPadding);
}

export interface ArrowOptions {
  /**
   * The arrow element to be positioned.
   * @default undefined
   */
  element: any;
  /**
   * The padding between the arrow element and the floating element edges.
   * Useful when the floating element has rounded corners.
   * @default 0
   */
  padding?: Padding | undefined;
}

/**
 * Provides data to position an inner element of the floating element so that it
 * appears centered to the reference element.
 * @see https://floating-ui.com/docs/arrow
 */
export const arrow = (
  options: ArrowOptions | Derivable<ArrowOptions>,
): Middleware => ({
  name: 'arrow',
  options,
  async fn(state) {
    const {placement, rects, platform, elements, middlewareData} = state;
    // Since `element` is required, we don't Partial<> the type.
    const {element, padding = 0} = evaluate(options, state) || {};

    if (element == null) {
      return {};
    }

    const paddingObject = getPaddingObject(padding);
    const axis = getAlignmentAxis(placement);
    const length = getAxisLength(axis);
    const arrowDimensions = await platform.getDimensions(element);
    const isYAxis = axis === 'y';
    const minProp = isYAxis ? 'top' : 'left';
    const maxProp = isYAxis ? 'bottom' : 'right';
    const clientProp = isYAxis ? 'clientHeight' : 'clientWidth';

    const endDiff =
      rects.reference[length] +
      rects.reference[axis] -
      state[axis] -
      rects.floating[length];
    const startDiff = state[axis] - rects.reference[axis];

    const arrowOffsetParent = await platform.getOffsetParent?.(element);
    let clientSize = arrowOffsetParent ? arrowOffsetParent[clientProp] : 0;

    // DOM platform can return `window` as the `offsetParent`.
    if (!clientSize || !(await platform.isElement?.(arrowOffsetParent))) {
      clientSize = elements.floating[clientProp] || rects.floating[length];
    }

    const centerToReference = endDiff / 2 - startDiff / 2;

    // If the padding is large enough that it causes the arrow to no longer be
    // centered, modify the padding so that it is centered.
    const arrowSize = arrowDimensions[length];
    const minPadding = getArrowPadding(
      paddingObject[minProp],
      clientSize,
      arrowSize,
    );
    const maxPadding = getArrowPadding(
      paddingObject[maxProp],
      clientSize,
      arrowSize,
    );

    // Make sure the arrow doesn't overflow the floating element if the center
    // point is outside the floating element's bounds.
    const max = clientSize - arrowSize - maxPadding;
    const center = clientSize / 2 - arrowSize / 2 + centerToReference;
    const offset = getArrowOffset(
      center,
      clientSize,
      arrowSize,
      minPadding,
      maxPadding,
    );

    // If the reference is small enough that the arrow's padding causes it to
    // to point to nothing for an aligned placement, adjust the offset of the
    // floating element itself. To ensure `shift()` continues to take action,
    // a single reset is performed when this is true.
    const shouldAddOffset =
      !middlewareData.arrow &&
      getAlignment(placement) != null &&
      center !== offset &&
      rects.reference[length] / 2 -
        (center < minPadding ? minPadding : maxPadding) -
        arrowSize / 2 <
        0;
    const alignmentOffset = shouldAddOffset
      ? center < minPadding
        ? center - minPadding
        : center - max
      : 0;

    return {
      [axis]: state[axis] + alignmentOffset,
      data: {
        [axis]: offset,
        centerOffset: center - offset - alignmentOffset,
        ...(shouldAddOffset && {alignmentOffset}),
      },
      reset: shouldAddOffset,
    };
  },
});
