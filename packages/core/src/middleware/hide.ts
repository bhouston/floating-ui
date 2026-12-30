import type {Rect, SideObject} from '@floating-ui/utils';
import {evaluate} from '@floating-ui/utils';

import type {DetectOverflowOptions} from '../detectOverflow';
import type {Derivable, Middleware} from '../types';

/**
 * @ensures vertical: rect.height !== 0 || Number.isNaN(overflow.top) || Number.isNaN(overflow.bottom) || result.top === overflow.top && result.bottom === overflow.bottom
 * @ensures horizontal: rect.width !== 0 || Number.isNaN(overflow.left) || Number.isNaN(overflow.right) || result.left === overflow.left && result.right === overflow.right
 * @ensures smaller: !(rect.height > 0) || !(result.top >= 0) || overflow.top >= rect.height
 */
function getSideOffsets(overflow: SideObject, rect: Rect): SideObject {
  return {
    top: overflow.top - rect.height,
    right: overflow.right - rect.width,
    bottom: overflow.bottom - rect.height,
    left: overflow.left - rect.width,
  };
}

/**
 * @ensures hidden: !(overflow.top >= 0 || overflow.right >= 0 || overflow.bottom >= 0 || overflow.left >= 0) || result
 * @ensures visible: !(overflow.top < 0 && overflow.right < 0 && overflow.bottom < 0 && overflow.left < 0) || !result
 */
function isAnySideFullyClipped(overflow: SideObject): boolean {
  return (
    overflow.top >= 0 ||
    overflow.right >= 0 ||
    overflow.bottom >= 0 ||
    overflow.left >= 0
  );
}

export interface HideOptions extends DetectOverflowOptions {
  /**
   * The strategy used to determine when to hide the floating element.
   */
  strategy?: 'referenceHidden' | 'escaped' | undefined;
}

/**
 * Provides data to hide the floating element in applicable situations, such as
 * when it is not in the same clipping context as the reference element.
 * @see https://floating-ui.com/docs/hide
 */
export const hide = (
  options: HideOptions | Derivable<HideOptions> = {},
): Middleware => ({
  name: 'hide',
  options,
  async fn(state) {
    const {rects, platform} = state;

    const {strategy = 'referenceHidden', ...detectOverflowOptions} = evaluate(
      options,
      state,
    );

    const escaped = strategy === 'escaped';
    const overflow = await platform.detectOverflow(state, {
      ...detectOverflowOptions,
      ...(escaped ? {altBoundary: true} : {elementContext: 'reference'}),
    });
    const offsets = getSideOffsets(
      overflow,
      escaped ? rects.floating : rects.reference,
    );

    return {
      data: {
        [`${strategy}Offsets`]: offsets,
        [strategy]: isAnySideFullyClipped(offsets),
      },
    };
  },
});
