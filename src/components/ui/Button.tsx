import React from 'react';
import { cn } from '../../lib/utils';

const base = 'inline-flex min-h-11 shrink-0 whitespace-nowrap [&_svg]:shrink-0 items-center justify-center gap-2 rounded-[2px] px-5 text-base font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60';

const variants = {
  primary: 'bg-son text-white hover:bg-son-dam',
  secondary: 'bg-muc text-men hover:bg-muc-phu',
  text: 'px-0 text-muc underline decoration-2 underline-offset-[5px] hover:text-son-dam',
  danger: 'bg-loi text-white hover:bg-[#6f0c1d]',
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
