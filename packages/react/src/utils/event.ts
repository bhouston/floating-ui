import {isAndroid, isJSDOM} from './platform';

export function stopEvent(event: Event | React.SyntheticEvent) {
  event.preventDefault();
  event.stopPropagation();
}

export function isReactEvent(event: any): event is React.SyntheticEvent {
  return 'nativeEvent' in event;
}

function hasVirtualClickShape(
  type: string,
  buttons: number,
  detail: number,
  pointerType: string | undefined,
  android: boolean,
): boolean {
  if (android && pointerType) {
    return type === 'click' && buttons === 1;
  }

  return detail === 0 && !pointerType;
}

// License: https://github.com/adobe/react-spectrum/blob/b35d5c02fe900badccd0cf1a8f23bb593419f238/packages/@react-aria/utils/src/isVirtualEvent.ts
export function isVirtualClick(event: MouseEvent | PointerEvent): boolean {
  // FIXME: Firefox is now emitting a deprecation warning for `mozInputSource`.
  // Try to find a workaround for this. `react-aria` source still has the check.
  if ((event as any).mozInputSource === 0 && event.isTrusted) {
    return true;
  }

  return hasVirtualClickShape(
    event.type,
    event.buttons,
    event.detail,
    (event as PointerEvent).pointerType,
    isAndroid(),
  );
}

function hasVirtualPointerShape(
  width: number,
  height: number,
  pressure: number,
  detail: number,
  pointerType: string,
  android: boolean,
): boolean {
  return (
    (!android && width === 0 && height === 0) ||
    (android &&
      width === 1 &&
      height === 1 &&
      pressure === 0 &&
      detail === 0 &&
      pointerType === 'mouse') ||
    // iOS VoiceOver returns 0.333• for width/height.
    (width < 1 &&
      height < 1 &&
      pressure === 0 &&
      detail === 0 &&
      pointerType === 'touch')
  );
}

export function isVirtualPointerEvent(event: PointerEvent) {
  return (
    !isJSDOM() &&
    hasVirtualPointerShape(
      event.width,
      event.height,
      event.pressure,
      event.detail,
      event.pointerType,
      isAndroid(),
    )
  );
}

/**
 * @ensures touch: pointerType !== 'touch' || !result
 * @ensures strict: !strict || result === (pointerType === 'mouse' || pointerType === 'pen')
 * @ensures loose: !!strict || !!pointerType || result
 */
export function isMouseLikePointerType(
  pointerType: string | undefined,
  strict?: boolean,
): boolean {
  // On some Linux machines with Chromium, mouse inputs return a `pointerType`
  // of "pen": https://github.com/floating-ui/floating-ui/issues/2015
  return (
    pointerType === 'mouse' ||
    pointerType === 'pen' ||
    (!strict && (pointerType === '' || pointerType === undefined))
  );
}
