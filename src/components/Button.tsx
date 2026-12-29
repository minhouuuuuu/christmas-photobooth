import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'quiet' | 'inverse' | 'paper';      // paper: secondary laid on an image
  busy?: boolean; 'data-close'?: boolean;
  state?: 'hover' | 'focus' | 'pressed';      // for the control page
};

export function Button({ variant = 'primary', busy = false, state, className = '', children, disabled, ...rest }: Props) {
  return (
    <button type="button" {...rest} disabled={disabled || busy} aria-busy={busy || undefined} data-state={state} className={`btn btn-${variant} ${className}`}>
      <span className="btn-label inline-flex items-center gap-2">{children}</span>
      {busy && <span className="spinner" aria-hidden><i /></span>}
    </button>
  );
}
