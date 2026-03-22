import { Fade } from '@mui/material';
import type { ReactNode } from 'react';

interface PageTransitionProps {
  children: ReactNode;
}

/** Fade-in wrapper for page content — respects prefers-reduced-motion via theme */
export default function PageTransition({ children }: PageTransitionProps) {
  return (
    <Fade in timeout={300}>
      <div>{children}</div>
    </Fade>
  );
}
