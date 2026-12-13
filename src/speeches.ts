/**
 * Every word spoken on the street, through one door. To change or add a line,
 * edit the file for whoever says it; to find one, look here first:
 *
 *   JENSEN      his keynote quotes, the curse and the ruin        speeches/protagonists.ts
 *   LAKESIDE    Alexey and Yudhister's conversations by the lake  speeches/protagonists.ts
 *   ALEXEY      the walker's three gestures and his answers       speeches/protagonists.ts
 *   YUDHISTER   what he says when Alexey faints                   speeches/protagonists.ts
 *   CROWD       the stop-scrolling remark and its replies, phone  speeches/crowd.ts
 *               reactions, apologies, outcries on a bump
 *   EXECUTIVES  rooftop small talk and phone calls                speeches/rooftop.ts
 *   GUARDS      the guards' phone calls                           speeches/rooftop.ts
 *   OCTOBOTS    chirps, splashes, quotes, greetings, banter       speeches/octobots.ts
 *
 * Words only: no timing, scoring or state. The modules under street/ decide
 * who says which line and when, and take their words from here. Which lines
 * have a recorded voice is in street/diction.json and street/dubbing.ts.
 */
export { ALEXEY, JENSEN, LAKESIDE, YUDHISTER } from './speeches/protagonists.ts'
export { CROWD } from './speeches/crowd.ts'
export { EXECUTIVES, GUARDS } from './speeches/rooftop.ts'
export { OCTOBOTS } from './speeches/octobots.ts'
