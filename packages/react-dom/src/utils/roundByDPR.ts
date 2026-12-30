import {getDPR} from './getDPR';

function roundToDPR(value: number, dpr: number): number {
  return Math.round(value * dpr) / dpr;
}

export function roundByDPR(element: Element, value: number) {
  return roundToDPR(value, getDPR(element));
}
