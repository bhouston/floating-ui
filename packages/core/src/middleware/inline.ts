import type {ClientRectObject, Padding, SideObject} from '@floating-ui/utils';
import {
  evaluate,
  getPaddingObject,
  getSide,
  getSideAxis,
  max,
  min,
  rectToClientRect,
} from '@floating-ui/utils';

import type {Derivable, Middleware} from '../types';

/**
 * @ensures start: Object.is(result.left, left) && Object.is(result.top, top)
 * @ensures size: Object.is(result.width, right - left) && Object.is(result.height, bottom - top)
 */
function getClientRect(
  left: number,
  top: number,
  right: number,
  bottom: number,
): ClientRectObject {
  return rectToClientRect({
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  });
}

/**
 * @ensures lefts: rects.every((rect) => Number.isNaN(result.left) || !(rect.left < result.left))
 * @ensures tops: rects.every((rect) => Number.isNaN(result.top) || !(rect.top < result.top))
 */
function getBoundingRect(rects: Array<ClientRectObject>): ClientRectObject {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  /**
   * @invariant 0 <= i && i <= rects.length
   * @invariant rects.every((rect, j) => j >= i || Number.isNaN(left) || !(rect.left < left))
   * @invariant rects.every((rect, j) => j >= i || Number.isNaN(top) || !(rect.top < top))
   */
  for (let i = 0; i < rects.length; i++) {
    const rect = rects[i];
    left = min(left, rect.left);
    top = min(top, rect.top);
    right = max(right, rect.right);
    bottom = max(bottom, rect.bottom);
  }
  return getClientRect(left, top, right, bottom);
}

/**
 * @ensures touching: !(a.left <= b.right && b.left <= a.right) || !result
 * @ensures apart: !(a.right < b.left || b.right < a.left) || result
 */
function areDisjoined(a: ClientRectObject, b: ClientRectObject): boolean {
  return a.left > b.right || b.left > a.right;
}

/**
 * @ensures outside: !(x <= rect.left - padding.left || x >= rect.right + padding.right || y <= rect.top - padding.top || y >= rect.bottom + padding.bottom) || !result
 * @ensures inside: !(x > rect.left - padding.left && x < rect.right + padding.right && y > rect.top - padding.top && y < rect.bottom + padding.bottom) || result
 */
function isPointInRect(
  rect: ClientRectObject,
  x: number,
  y: number,
  padding: SideObject,
): boolean {
  return (
    x > rect.left - padding.left &&
    x < rect.right + padding.right &&
    y > rect.top - padding.top &&
    y < rect.bottom + padding.bottom
  );
}

export function getRectsByLine(rects: Array<ClientRectObject>) {
  const sortedRects = rects.slice().sort((a, b) => a.y - b.y);
  const groups = [];
  let prevRect: ClientRectObject | null = null;
  for (let i = 0; i < sortedRects.length; i++) {
    const rect = sortedRects[i];
    if (!prevRect || rect.y - prevRect.y > prevRect.height / 2) {
      groups.push([rect]);
    } else {
      groups[groups.length - 1].push(rect);
    }
    prevRect = rect;
  }
  return groups.map(getBoundingRect);
}

export interface InlineOptions {
  /**
   * Viewport-relative `x` coordinate to choose a `ClientRect`.
   * @default undefined
   */
  x?: number | undefined;
  /**
   * Viewport-relative `y` coordinate to choose a `ClientRect`.
   * @default undefined
   */
  y?: number | undefined;
  /**
   * Represents the padding around a disjoined rect when choosing it.
   * @default 2
   */
  padding?: Padding | undefined;
}

/**
 * Provides improved positioning for inline reference elements that can span
 * over multiple lines, such as hyperlinks or range selections.
 * @see https://floating-ui.com/docs/inline
 */
export const inline = (
  options: InlineOptions | Derivable<InlineOptions> = {},
): Middleware => ({
  name: 'inline',
  options,
  async fn(state) {
    const {placement, elements, rects, platform, strategy} = state;
    // A MouseEvent's client{X,Y} coords can be up to 2 pixels off a
    // ClientRect's bounds, despite the event listener being triggered. A
    // padding of 2 seems to handle this issue.
    const {padding = 2, x, y} = evaluate(options, state);

    const nativeClientRects = Array.from(
      (await platform.getClientRects?.(elements.reference)) || [],
    );

    // No rects (e.g. a hidden or detached reference, or a collapsed range) —
    // keep the existing reference rect rather than resetting to an invalid
    // one with non-finite values.
    if (!nativeClientRects.length) {
      return {};
    }

    const clientRects = getRectsByLine(nativeClientRects);
    const fallback = getBoundingRect(nativeClientRects);
    const paddingObject = getPaddingObject(padding);

    function getBoundingClientRect() {
      // There are two rects and they are disjoined.
      if (
        clientRects.length === 2 &&
        areDisjoined(clientRects[0], clientRects[1]) &&
        x != null &&
        y != null
      ) {
        // Find the first rect in which the point is fully inside.
        return (
          clientRects.find((rect) =>
            isPointInRect(rect, x, y, paddingObject),
          ) || fallback
        );
      }

      // There are 2 or more connected rects.
      if (clientRects.length >= 2) {
        if (getSideAxis(placement) === 'y') {
          const firstRect = clientRects[0];
          const lastRect = clientRects[clientRects.length - 1];
          const {left, right} =
            getSide(placement) === 'top' ? firstRect : lastRect;

          return getClientRect(left, firstRect.top, right, lastRect.bottom);
        }

        const isLeftSide = getSide(placement) === 'left';
        const maxRight = max(...clientRects.map((rect) => rect.right));
        const minLeft = min(...clientRects.map((rect) => rect.left));
        const measureRects = clientRects.filter((rect) =>
          isLeftSide ? rect.left === minLeft : rect.right === maxRight,
        );

        return getClientRect(
          minLeft,
          measureRects[0].top,
          maxRight,
          measureRects[measureRects.length - 1].bottom,
        );
      }

      return fallback;
    }

    const resetRects = await platform.getElementRects({
      reference: {
        getBoundingClientRect,
        contextElement: (await platform.isElement?.(elements.reference))
          ? elements.reference
          : elements.reference?.contextElement,
      },
      floating: elements.floating,
      strategy,
    });

    if (
      rects.reference.x !== resetRects.reference.x ||
      rects.reference.y !== resetRects.reference.y ||
      rects.reference.width !== resetRects.reference.width ||
      rects.reference.height !== resetRects.reference.height
    ) {
      return {
        reset: {
          rects: resetRects,
        },
      };
    }

    return {};
  },
});
