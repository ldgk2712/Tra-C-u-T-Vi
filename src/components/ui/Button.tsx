import React from 'react';
import { cn } from '../../lib/utils';

const base = 'inline-flex min-h-11 shrink-0 whitespace-nowrap [&_svg]:shrink-0 items-center justify-center gap-2 rounded-[4px] px-5 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60';

const variants = {
  primary: 'bg-tim text-white hover:bg-tim-dam',
  secondary: 'border border-vien bg-mat text-muc hover:border-tim hover:text-tim',
  text: 'px-2 text-tim underline-offset-4 hover:underline',
  light: 'bg-dem-chu text-dem hover:bg-white',
  danger: 'bg-loi text-white hover:bg-[#7d1527]',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', className, type = 'button', ...props }, ref) => (
    <button ref={ref} type={type} className={cn(base, variants[variant], className)} {...props} />
  ),
);
Button.displayName = 'Button';
