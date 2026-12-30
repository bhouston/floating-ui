import type {Coords, Dimensions, Padding, SideObject} from '@floating-ui/utils';
import {evaluate, getPaddingObject, rectToClientRect} from '@floating-ui/utils';

import type {
  Boundary,
  Derivable,
  ElementContext,
  MiddlewareState,
  RootBoundary,
} from './types';

export interface DetectOverflowOptions {
  /**
   * The clipping element(s) or area in which overflow will be checked.
   * @default 'clippingAncestors'
   */
  boundary?: Boundary | undefined;
  /**
   * The root clipping area in which overflow will be checked.
   * @default 'viewport'
   */
  rootBoundary?: RootBoundary | undefined;
  /**
   * The element in which overflow is being checked relative to a boundary.
   * @default 'floating'
   */
  elementContext?: ElementContext | undefined;
  /**
   * Whether to check for overflow using the alternate element's boundary
   * (`clippingAncestors` boundary only).
   * @default false
   */
  altBoundary?: boolean | undefined;
  /**
   * Virtual padding for the resolved overflow detection offsets.
   * @default 0
   */
  padding?: Padding | undefined;
}

/**
 * A zero-length axis carries no scale, so fall back to the other one: CSS zoom
 * is uniform, and that is the only scaling a Window offsetParent has.
 * @ensures usable: result.x !== 0 && result.y !== 0 && !Number.isNaN(result.x) && !Number.isNaN(result.y)
 * @ensures flatRect: rect.height !== 0 || rect.width === 0 || clientRect.width === 0 || Number.isNaN(clientRect.width) || result.x === result.y
 */
function getRectScale(clientRect: Dimensions, rect: Dimensions): Coords {
  const scaleX = rect.width ? clientRect.width / rect.width : 0;
  const scaleY = rect.height ? clientRect.height / rect.height : 0;
  return {
    x: scaleX || scaleY || 1,
    y: scaleY || scaleX || 1,
  };
}

/**
 * @ensures overflowing: !(scale > 0) || padding !== 0 || !(result > 0) || limit > edge
 * @ensures inside: !(scale > 0) || padding !== 0 || !(result < 0) || limit < edge
 */
function getSideOverflow(
  limit: number,
  edge: number,
  padding: number,
  scale: number,
): number {
  const distance = limit - edge + padding;
  /**
   * @assert padding !== 0 || !(distance > 0) || limit > edge
   * @assert padding !== 0 || !(distance < 0) || limit < edge
   * @assert !(scale > 0) || !(distance / scale > 0) || distance > 0
   * @assert !(scale > 0) || !(distance / scale < 0) || distance < 0
   */
  return distance / scale;
}

/**
 * Resolves with an object of overflow side offsets that determine how much the
 * element is overflowing a given clipping boundary on each side.
 * - positive = overflowing the boundary by that number of pixels
 * - negative = how many pixels left before it will overflow
 * - 0 = lies flush with the boundary
 * @see https://floating-ui.com/docs/detectOverflow
 */
export async function detectOverflow(
  state: MiddlewareState,
  options: DetectOverflowOptions | Derivable<DetectOverflowOptions> = {},
): Promise<SideObject> {
  const {x, y, platform, rects, elements, strategy} = state;

  const {
    boundary = 'clippingAncestors',
    rootBoundary = 'viewport',
    elementContext = 'floating',
    altBoundary = false,
    padding = 0,
  } = evaluate(options, state);

  const paddingObject = getPaddingObject(padding);
  const altContext = elementContext === 'floating' ? 'reference' : 'floating';
  const element = elements[altBoundary ? altContext : elementContext];

  const clippingClientRect = rectToClientRect(
    await platform.getClippingRect({
      element:
        (await platform.isElement?.(element)) ?? true
          ? element
          : element.contextElement ||
            (await platform.getDocumentElement?.(elements.floating)),
      boundary,
      rootBoundary,
      strategy,
    }),
  );

  const rect =
    elementContext === 'floating'
      ? {x, y, width: rects.floating.width, height: rects.floating.height}
      : rects.reference;

  const offsetParent = await platform.getOffsetParent?.(elements.floating);

  const elementClientRect = rectToClientRect(
    platform.convertOffsetParentRelativeRectToViewportRelativeRect
      ? await platform.convertOffsetParentRelativeRectToViewportRelativeRect({
          elements,
          rect,
          offsetParent,
          strategy,
        })
      : rect,
  );

  const offsetScale =
    ((await platform.isElement?.(offsetParent)) &&
      (await platform.getScale?.(offsetParent))) ||
    getRectScale(elementClientRect, rect);

  return {
    top: getSideOverflow(
      clippingClientRect.top,
      elementClientRect.top,
      paddingObject.top,
      offsetScale.y,
    ),
    bottom: getSideOverflow(
      elementClientRect.bottom,
      clippingClientRect.bottom,
      paddingObject.bottom,
      offsetScale.y,
    ),
    left: getSideOverflow(
      clippingClientRect.left,
      elementClientRect.left,
      paddingObject.left,
      offsetScale.x,
    ),
    right: getSideOverflow(
      elementClientRect.right,
      clippingClientRect.right,
      paddingObject.right,
      offsetScale.x,
    ),
  };
}
