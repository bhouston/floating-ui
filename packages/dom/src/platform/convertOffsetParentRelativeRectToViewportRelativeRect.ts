import type {Elements, Rect, Strategy} from '@floating-ui/core';
import {createCoords} from '@floating-ui/utils';
import {
  getDocumentElement,
  getNodeName,
  getNodeScroll,
  isElement,
  isHTMLElement,
  isOverflowElement,
} from '@floating-ui/utils/dom';

import {getBoundingClientRect} from '../utils/getBoundingClientRect';
import {getCurrentCSSZoom} from '../utils/getCurrentCSSZoom';
import {getScale} from './getScale';
import {getHTMLOffset} from '../utils/getHTMLOffset';

/** @ensures scale !== 1 || Object.is(result, coord - scroll + offset + htmlOffset) */
function toViewportCoord(
  coord: number,
  scale: number,
  scroll: number,
  offset: number,
  htmlOffset: number,
): number {
  return coord * scale - scroll + offset + htmlOffset;
}

export function convertOffsetParentRelativeRectToViewportRelativeRect({
  elements,
  rect,
  offsetParent,
  strategy,
}: {
  elements?: Elements | undefined;
  rect: Rect;
  offsetParent: Element | Window;
  strategy: Strategy;
}): Rect {
  const isFixed = strategy === 'fixed';
  const documentElement = getDocumentElement(offsetParent);

  if (offsetParent === documentElement) {
    return rect;
  }

  let scroll = {scrollLeft: 0, scrollTop: 0};
  let scale = createCoords(1);
  let offsetX = 0;
  let offsetY = 0;
  const isOffsetParentAnHTMLElement = isHTMLElement(offsetParent);

  if (isOffsetParentAnHTMLElement || !isFixed) {
    if (
      getNodeName(offsetParent) !== 'body' ||
      isOverflowElement(documentElement)
    ) {
      scroll = getNodeScroll(offsetParent);
    }

    if (isOffsetParentAnHTMLElement) {
      const offsetRect = getBoundingClientRect(offsetParent);
      scale = getScale(offsetParent);
      offsetX = offsetRect.x + offsetParent.clientLeft * scale.x;
      offsetY = offsetRect.y + offsetParent.clientTop * scale.y;
    }
  }

  const htmlOffset =
    !isOffsetParentAnHTMLElement && !isFixed
      ? getHTMLOffset(documentElement, scroll)
      : createCoords(0);

  if (!isElement(offsetParent) && elements) {
    scale = createCoords(getCurrentCSSZoom(elements.floating));
  }

  return {
    width: rect.width * scale.x,
    height: rect.height * scale.y,
    x: toViewportCoord(
      rect.x,
      scale.x,
      scroll.scrollLeft * (isOffsetParentAnHTMLElement ? scale.x : 1),
      offsetX,
      htmlOffset.x,
    ),
    y: toViewportCoord(
      rect.y,
      scale.y,
      scroll.scrollTop * (isOffsetParentAnHTMLElement ? scale.y : 1),
      offsetY,
      htmlOffset.y,
    ),
  };
}
