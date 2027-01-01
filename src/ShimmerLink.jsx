// Shimmer perimeter adapted from Magic UI's Shimmer Button (MIT).
import React from 'react';
export default function ShimmerLink({children,...props}) {
  return <a {...props} className={'button-primary shimmer-link '+(props.className||'')}><span>{children}</span></a>;
}
