/** @ensures result.startsWith('data-floating-ui-') && result.endsWith(name) */
export function createAttribute(name: string): string {
  return `data-floating-ui-${name}`;
}
