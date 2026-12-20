'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';

export function MotionDiv(props: Omit<HTMLMotionProps<'div'>, 'ref'>) {
  return <motion.div {...props} />;
}

export function MotionLi(props: Omit<HTMLMotionProps<'li'>, 'ref'>) {
  return <motion.li {...props} />;
}
