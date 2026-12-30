import {
  evaluate,
  getAlignment,
  getSide,
  getSideAxis,
  max,
  min,
} from '@floating-ui/utils';

import type {DetectOverflowOptions} from '../detectOverflow';
import type {Derivable, Middleware, MiddlewareState} from '../types';

// Method syntax keeps callback parameters bivariant, but expressing the
// explicit `| undefined` required by `exactOptionalPropertyTypes` needs
// property syntax, which is contravariant under `strictFunctionTypes`.
// Extracting the function from a method position restores that bivariance so
// consumers can still assign callbacks with narrower parameter types.
type BivariantCallback<T extends (...args: any[]) => any> = {
  bivariance(...args: Parameters<T>): ReturnType<T>;
}['bivariance'];

export interface SizeOptions extends DetectOverflowOptions {
  /**
   * Function that is called to perform style mutations to the floating element
   * to change its size.
   * @default undefined
   */
  apply?:
    | BivariantCallback<
        (
          args: MiddlewareState & {
            availableWidth: number;
            availableHeight: number;
          },
        ) => void | Promise<void>
      >
    | undefined;
}

/**
 * How long the element can be before it overflows along one axis.
 * @requires !isShifted || hasShift
 * @ensures moves: !isShifted || Object.is(result, length - startOverflow - endOverflow)
 * @ensures growsToEnd: isShifted || isCentered || growsToStart || !(result > length - endOverflow)
 * @ensures growsToStart: isShifted || isCentered || !growsToStart || !(result > length - startOverflow)
 * @ensures growsBothWays: hasShift || !isCentered || Object.is(result, length - 2 * Math.max(startOverflow, endOverflow))
 */
function getAvailableLength(
  length: number,
  startOverflow: number,
  endOverflow: number,
  growsToStart: boolean,
  isCentered: boolean,
  isShifted: boolean,
  hasShift: boolean,
): number {
  if (!hasShift && isCentered) {
    return length - 2 * max(startOverflow, endOverflow);
  }

  const maximumClippingLength = length - startOverflow - endOverflow;
  return isShifted
    ? maximumClippingLength
    : min(
        length - (growsToStart ? startOverflow : endOverflow),
        maximumClippingLength,
      );
}

/**
 * Provides data that allows you to change the size of the floating element —
 * for instance, prevent it from overflowing the clipping boundary or match the
 * width of the reference element.
 * @see https://floating-ui.com/docs/size
 */
export const size = (
  options: SizeOptions | Derivable<SizeOptions> = {},
): Middleware => ({
  name: 'size',
  options,
  async fn(state) {
    const {placement, rects, platform, elements} = state;

    const {apply = () => {}, ...detectOverflowOptions} = evaluate(
      options,
      state,
    );

    const overflow = await platform.detectOverflow(
      state,
      detectOverflowOptions,
    );
    const side = getSide(placement);
    const alignment = getAlignment(placement);
    const isYAxis = getSideAxis(placement) === 'y';
    const {width, height} = rects.floating;

    let heightSide: 'top' | 'bottom';
    let widthSide: 'left' | 'right';

    if (isYAxis) {
      heightSide = side as 'top' | 'bottom';
      widthSide =
        alignment ===
        ((await platform.isRTL?.(elements.floating)) ? 'start' : 'end')
          ? 'left'
          : 'right';
    } else {
      widthSide = side as 'left' | 'right';
      heightSide = alignment === 'end' ? 'top' : 'bottom';
    }

    const shiftData = state.middlewareData.shift;

    const availableHeight = getAvailableLength(
      height,
      overflow.top,
      overflow.bottom,
      heightSide === 'top',
      !alignment && !isYAxis,
      !!shiftData?.enabled.y,
      !!shiftData,
    );
    const availableWidth = getAvailableLength(
      width,
      overflow.left,
      overflow.right,
      widthSide === 'left',
      !alignment && isYAxis,
      !!shiftData?.enabled.x,
      !!shiftData,
    );

    await apply({...state, availableWidth, availableHeight});

    const nextDimensions = await platform.getDimensions(elements.floating);

    if (width !== nextDimensions.width || height !== nextDimensions.height) {
      return {
        reset: {
          rects: true,
        },
      };
    }

    return {};
  },
});
