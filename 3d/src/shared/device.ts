/** Phones and tablets get lighter materials, fewer lights and smaller pictures. */
export const PHONE = matchMedia('(pointer:coarse)').matches || (import.meta.env.DEV && location.search.includes('phone'));
export const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
