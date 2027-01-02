type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

export type Alignment = 'start' | 'end';
export type Side = 'top' | 'right' | 'bottom' | 'left';
export type AlignedPlacement = `${Side}-${Alignment}`;
export type Placement = Prettify<Side | AlignedPlacement>;
export type Strategy = 'absolute' | 'fixed';
export type Axis = 'x' | 'y';
export type Coords = {x: number; y: number};
export type Length = 'width' | 'height';
export type Dimensions = {width: number; height: number};
export type SideObject = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};
export type Rect = Prettify<Coords & Dimensions>;
type PaddingObject = {
  top?: number | undefined;
  right?: number | undefined;
  bottom?: number | undefined;
  left?: number | undefined;
};
export type Padding = number | PaddingObject;
export type ClientRectObject = Prettify<Rect & SideObject>;

export interface ElementRects {
  reference: Rect;
  floating: Rect;
}

/**
 * Custom positioning reference element.
 * @see https://floating-ui.com/docs/virtual-elements
 */
export interface VirtualElement {
  getBoundingClientRect(): ClientRectObject;
  getClientRects?: (() => Array<ClientRectObject>) | undefined;
  contextElement?: any;
}

export const sides: Side[] = ['top', 'right', 'bottom', 'left'];
export const alignments: Alignment[] = ['start', 'end'];
export const placements: Placement[] = sides.reduce(
  (acc: Placement[], side) => acc.concat(side, `${side}-start`, `${side}-end`),
  [],
);

export const min = Math.min;
export const max = Math.max;
export const round = Math.round;
export const floor = Math.floor;
/** @ensures Object.is(result.x, v) && Object.is(result.y, v) */
export const createCoords = (v: number): Coords => ({x: v, y: v});

const oppositeSideMap: {readonly [key in Side]: Side} = {
  left: 'right',
  right: 'left',
  bottom: 'top',
  top: 'bottom',
};

/**
 * @ensures unchanged: !(start <= value && value <= end) || result === value
 * @ensures range: !(start <= end) || Number.isNaN(value) || start <= result && result <= end
 * @ensures startWins: !(end < start) || Number.isNaN(value) || result === start
 */
export function clamp(start: number, value: number, end: number): number {
  return max(start, min(value, end));
}

export function evaluate<T, P>(value: T | ((param: P) => T), param: P): T {
  return typeof value === 'function'
    ? (value as (param: P) => T)(param)
    : value;
}

/**
 * @ensures placement.startsWith(result)
 */
export function getSide(placement: Placement): Side {
  const side = placement.split('-')[0];
  return side === 'top' || side === 'right' || side === 'bottom'
    ? side
    : 'left';
}

/**
 * @ensures (result === 'start') === placement.endsWith('-start')
 * @ensures (result === 'end') === placement.endsWith('-end')
 */
export function getAlignment(placement: Placement): Alignment | undefined {
  const alignment = placement.split('-')[1];
  return alignment === 'start' || alignment === 'end' ? alignment : undefined;
}

/** @ensures result !== axis */
export function getOppositeAxis(axis: Axis): Axis {
  return axis === 'x' ? 'y' : 'x';
}

/** @ensures (result === 'width') === (axis === 'x') */
export function getAxisLength(axis: Axis): Length {
  return axis === 'y' ? 'height' : 'width';
}

/**
 * @ensures (result === 'y') === (placement.startsWith('top') || placement.startsWith('bottom'))
 */
export function getSideAxis(placement: Placement): Axis {
  const firstChar = placement[0];
  return firstChar === 't' || firstChar === 'b' ? 'y' : 'x';
}

/**
 * @ensures (result === 'x') === (placement.startsWith('top') || placement.startsWith('bottom'))
 */
export function getAlignmentAxis(placement: Placement): Axis {
  return getOppositeAxis(getSideAxis(placement));
}

/**
 * @ensures onAxis: (result[0] === 'left' || result[0] === 'right') === (placement.startsWith('top') || placement.startsWith('bottom'))
 * @ensures opposite: result[0] === 'left' && result[1] === 'right' || result[0] === 'right' && result[1] === 'left' || result[0] === 'top' && result[1] === 'bottom' || result[0] === 'bottom' && result[1] === 'top'
 * @ensures startGrowsToEnd: placement !== 'right-start' || rects.reference.height > rects.floating.height || result[0] === 'bottom'
 * @ensures mirrored: placement !== 'top-start' || rects.reference.width > rects.floating.width || result[0] === (rtl ? 'left' : 'right')
 */
export function getAlignmentSides(
  placement: Placement,
  rects: ElementRects,
  rtl = false,
): [Side, Side] {
  const alignment = getAlignment(placement);
  const alignmentAxis = getAlignmentAxis(placement);
  const isReferenceLonger =
    alignmentAxis === 'x'
      ? rects.reference.width > rects.floating.width
      : rects.reference.height > rects.floating.height;

  let mainAlignmentSide: Side =
    alignmentAxis === 'x'
      ? alignment === (rtl ? 'end' : 'start')
        ? 'right'
        : 'left'
      : alignment === 'start'
        ? 'bottom'
        : 'top';

  if (isReferenceLonger) {
    mainAlignmentSide = getOppositeSide(mainAlignmentSide);
  }

  return [mainAlignmentSide, getOppositeSide(mainAlignmentSide)];
}

export function getExpandedPlacements(placement: Placement): Array<Placement> {
  const oppositePlacement = getOppositePlacement(placement);

  return [
    getOppositeAlignmentPlacement(placement),
    oppositePlacement,
    getOppositeAlignmentPlacement(oppositePlacement),
  ];
}

/**
 * @ensures vertical: (placement !== 'top-start' || result === 'top-end') && (placement !== 'top-end' || result === 'top-start') && (placement !== 'bottom-start' || result === 'bottom-end') && (placement !== 'bottom-end' || result === 'bottom-start')
 * @ensures horizontal: (placement !== 'left-start' || result === 'left-end') && (placement !== 'left-end' || result === 'left-start') && (placement !== 'right-start' || result === 'right-end') && (placement !== 'right-end' || result === 'right-start')
 * @ensures plain: placement.includes('start') || placement.includes('end') || result === placement
 */
function swapAlignment(placement: string): string {
  return placement.includes('start')
    ? placement.replace('start', 'end')
    : placement.replace('end', 'start');
}

export function getOppositeAlignmentPlacement<T extends string>(
  placement: T,
): T {
  return swapAlignment(placement) as T;
}

/**
 * @ensures twoSides: result.length === 2 && result[0] !== result[1]
 * @ensures horizontal: !(placement.startsWith('top') || placement.startsWith('bottom')) || result.every((side) => side === 'left' || side === 'right') && result[0] === (isStart === !rtl ? 'left' : 'right')
 * @ensures vertical: !(placement.startsWith('left') || placement.startsWith('right')) || result.every((side) => side === 'top' || side === 'bottom') && result[0] === (isStart ? 'top' : 'bottom')
 */
function getSideList(
  placement: Placement,
  isStart: boolean,
  rtl?: boolean,
): Placement[] {
  if (getSideAxis(placement) === 'y') {
    return isStart !== !!rtl ? ['left', 'right'] : ['right', 'left'];
  }

  return isStart ? ['top', 'bottom'] : ['bottom', 'top'];
}

export function getOppositeAxisPlacements(
  placement: Placement,
  flipAlignment: boolean,
  direction: 'none' | Alignment,
  rtl?: boolean,
): Placement[] {
  const alignment = getAlignment(placement);
  let list = getSideList(placement, direction === 'start', rtl);

  if (alignment) {
    list = list.map((side) => `${side}-${alignment}` as Placement);

    if (flipAlignment) {
      list = list.concat(list.map(getOppositeAlignmentPlacement));
    }
  }

  return list;
}

/**
 * @ensures result !== side && (result === 'top' || result === 'bottom') === (side === 'top' || side === 'bottom')
 */
function getOppositeSide(side: Side): Side {
  return oppositeSideMap[side];
}

/**
 * @requires placement.startsWith(side)
 * @ensures opposite: result.startsWith(opposite)
 * @ensures alignment: result.slice(opposite.length) === placement.slice(side.length)
 */
function replaceSide(placement: string, side: Side, opposite: Side): string {
  return opposite + placement.slice(side.length);
}

export function getOppositePlacement<T extends string>(placement: T): T {
  const side = getSide(placement as Placement);
  return replaceSide(placement, side, getOppositeSide(side)) as T;
}

/**
 * @ensures given: (padding.top === undefined || Object.is(result.top, padding.top)) && (padding.right === undefined || Object.is(result.right, padding.right)) && (padding.bottom === undefined || Object.is(result.bottom, padding.bottom)) && (padding.left === undefined || Object.is(result.left, padding.left))
 * @ensures missing: (padding.top !== undefined || result.top === 0) && (padding.right !== undefined || result.right === 0) && (padding.bottom !== undefined || result.bottom === 0) && (padding.left !== undefined || result.left === 0)
 */
export function expandPaddingObject(padding: PaddingObject): SideObject {
  return {
    top: padding.top ?? 0,
    right: padding.right ?? 0,
    bottom: padding.bottom ?? 0,
    left: padding.left ?? 0,
  };
}

export function getPaddingObject(padding: Padding): SideObject {
  return typeof padding !== 'number'
    ? expandPaddingObject(padding)
    : {top: padding, right: padding, bottom: padding, left: padding};
}

/**
 * @ensures position: Object.is(result.x, rect.x) && Object.is(result.left, rect.x) && Object.is(result.y, rect.y) && Object.is(result.top, rect.y)
 * @ensures size: Object.is(result.width, rect.width) && Object.is(result.height, rect.height)
 * @ensures wide: !(rect.width >= 0) || !Number.isFinite(rect.x) || result.left <= result.right
 * @ensures high: !(rect.height >= 0) || !Number.isFinite(rect.y) || result.top <= result.bottom
 */
export function rectToClientRect(rect: Rect): ClientRectObject {
  const {x, y, width, height} = rect;
  return {
    width,
    height,
    top: y,
    left: x,
    right: x + width,
    bottom: y + height,
    x,
    y,
  };
}
