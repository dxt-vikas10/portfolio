// Adapted from Motion-Primitives Animated Number (MIT).
import React, { useEffect } from 'react';
import { motion, useSpring, useTransform, useReducedMotion } from 'motion/react';

export default function AnimatedNumber({ value }) {
  const reduced=useReducedMotion();
  const spring=useSpring(value,{stiffness:160,damping:26});
  const display=useTransform(spring,current=>Math.round(current).toLocaleString());
  useEffect(()=>{spring.set(value);},[spring,value]);
  return <motion.span style={{fontVariantNumeric:'tabular-nums'}}>{reduced?value:display}</motion.span>;
}
