import {tabbable, type FocusableElement} from 'tabbable';
import {activeElement, contains, getDocument} from './element';

export const getTabbableOptions = () =>
  ({
    getShadowRoot: true,
    displayCheck:
      // JSDOM does not support the `tabbable` library. To solve this we can
      // check if `ResizeObserver` is a real function (not polyfilled), which
      // determines if the current environment is JSDOM-like.
      typeof ResizeObserver === 'function' &&
      ResizeObserver.toString().includes('[native code]')
        ? 'full'
        : 'none',
  }) as const;

/**
 * @requires dir === 1 || dir === -1
 * @ensures outside: index !== -1 || Object.is(result, dir === 1 ? 0 : length - 1)
 * @ensures inside: index === -1 || Object.is(result, index + dir)
 */
function getNextTabbableIndex(
  index: number,
  length: number,
  dir: 1 | -1,
): number {
  return index === -1 ? (dir === 1 ? 0 : length - 1) : index + dir;
}

function getTabbableIn(
  container: HTMLElement,
  dir: 1 | -1,
): FocusableElement | undefined {
  const list = tabbable(container, getTabbableOptions());
  const len = list.length;
  if (len === 0) return;

  const active = activeElement(getDocument(container)) as FocusableElement;
  const index = list.indexOf(active);

  return list[getNextTabbableIndex(index, len, dir)];
}

export function getNextTabbable(
  referenceElement: Element | null,
): FocusableElement | null {
  return (
    getTabbableIn(getDocument(referenceElement).body, 1) ||
    (referenceElement as FocusableElement)
  );
}

export function getPreviousTabbable(
  referenceElement: Element | null,
): FocusableElement | null {
  return (
    getTabbableIn(getDocument(referenceElement).body, -1) ||
    (referenceElement as FocusableElement)
  );
}

export function isOutsideEvent(
  event: FocusEvent | React.FocusEvent,
  container?: Element,
) {
  const containerElement = container || (event.currentTarget as Element);
  const relatedTarget = event.relatedTarget as HTMLElement | null;
  return !relatedTarget || !contains(containerElement, relatedTarget);
}

export function disableFocusInside(container: HTMLElement) {
  const tabbableElements = tabbable(container, getTabbableOptions());
  tabbableElements.forEach((element) => {
    element.dataset.tabindex = element.getAttribute('tabindex') || '';
    element.setAttribute('tabindex', '-1');
  });
}

export function enableFocusInside(container: HTMLElement) {
  const elements = container.querySelectorAll<HTMLElement>('[data-tabindex]');
  elements.forEach((element) => {
    const tabindex = element.dataset.tabindex;
    delete element.dataset.tabindex;
    if (tabindex) {
      element.setAttribute('tabindex', tabindex);
    } else {
      element.removeAttribute('tabindex');
    }
  });
}
