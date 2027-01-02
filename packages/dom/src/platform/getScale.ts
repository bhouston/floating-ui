import type {Coords} from '@floating-ui/core';
import {createCoords, round} from '@floating-ui/utils';
import {isHTMLElement} from '@floating-ui/utils/dom';

import type {VirtualElement} from '../types';
import {getCssDimensions} from '../utils/getCssDimensions';
import {unwrapElement} from '../utils/unwrapElement';

/**
 * 0, NaN, or Infinity always fall back to 1.
 * @ensures usable: Number.isFinite(result) && result !== 0
 * @ensures kept: rendered / css === 0 || !Number.isFinite(rendered / css) || result === rendered / css
 */
function getAxisScale(rendered: number, css: number): number {
  const scale = rendered / css;
  return scale && Number.isFinite(scale) ? scale : 1;
}

export function getScale(element: Element | VirtualElement): Coords {
  const domElement = unwrapElement(element);

  if (!isHTMLElement(domElement)) {
    return createCoords(1);
  }

  const rect = domElement.getBoundingClientRect();
  const {width, height, $} = getCssDimensions(domElement);

  return {
    x: getAxisScale($ ? round(rect.width) : rect.width, width),
    y: getAxisScale($ ? round(rect.height) : rect.height, height),
  };
}
