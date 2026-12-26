export const ease = [0.22, 1, 0.36, 1] as const;
export const ui = { duration: 0.24, ease };
export const springMessage = { type: "spring", stiffness: 320, damping: 36 } as const;
export const springObject = { type: "spring", stiffness: 400, damping: 30 } as const;
export const springTotal = { stiffness: 140, damping: 24 };
export const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: springMessage };
