import { STATUS_LABEL } from '../../core/constants';
import type { Element, Star } from '../../core/types';

export const ELEMENT_TEXT: Record<Element, string> = {
  kim: 'text-kim', moc: 'text-moc', thuy: 'text-thuy', hoa: 'text-hoa', tho: 'text-tho',
};
export const ELEMENT_BG: Record<Element, string> = {
  kim: 'bg-kim', moc: 'bg-moc', thuy: 'bg-thuy', hoa: 'bg-hoa', tho: 'bg-tho',
};

export function StarName({ star, className = '', words }: { star: Star; className?: string; words?: boolean }) {
  return (
    <span className={`${ELEMENT_TEXT[star.element]} ${className}`}>
      {star.name}
      {star.status && words && <span className="ml-2 font-sans text-sm font-normal text-ink-3">{STATUS_LABEL[star.status].toLowerCase()}</span>}
      {star.status && !words && <abbr title={STATUS_LABEL[star.status]} className="ml-0.5 text-[0.75em] font-normal no-underline opacity-90">({star.status})</abbr>}
    </span>
  );
}
