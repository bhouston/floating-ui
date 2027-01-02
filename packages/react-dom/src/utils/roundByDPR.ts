import {getDPR} from './getDPR';

/**
 * @ensures whole: dpr !== 1 || Object.is(result, Math.round(value))
 * @ensures sign: !(dpr > 0 && value >= 0) || !(result < 0)
 */
function roundToDPR(value: number, dpr: number): number {
  return Math.round(value * dpr) / dpr;
}

export function roundByDPR(element: Element, value: number) {
  return roundToDPR(value, getDPR(element));
}
