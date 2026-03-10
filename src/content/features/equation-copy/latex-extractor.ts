import { SELECTORS } from '../../core/selectors';

/** Extract the original LaTeX source from a KaTeX element */
export function extractLatex(katexEl: HTMLElement): string | null {
  const annotation = katexEl.querySelector(SELECTORS.katexAnnotation);
  return annotation?.textContent ?? null;
}

/** Check if this is a display (block) equation vs inline */
export function isDisplayEquation(katexEl: HTMLElement): boolean {
  return katexEl.closest(SELECTORS.katexDisplay) !== null;
}

/** Wrap LaTeX with appropriate delimiters */
export function wrapLatex(latex: string, isDisplay: boolean): string {
  if (isDisplay) {
    return `$$\n${latex}\n$$`;
  }
  return `$${latex}$`;
}
