/** One 4-point scale, named by size. Screen edges use `md`. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  smd: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/** The minimum tappable size, from the HIG (44) and Material (48): we take the larger. */
export const minTouchTarget = 48;

/** Content stops growing past this width on tablets and the web, so lines stay readable. */
export const maxContentWidth = 640;
