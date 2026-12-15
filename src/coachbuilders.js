import { sportBody } from './sport.js';
import { utility } from './utility.js';
import { touring } from './touring.js';
import { sedan } from './sedan.js';
export const coachbuilders = {
  coupe: sportBody,
  porsche: sportBody,
  hatch: touring,
  wagon: touring,
  suv: utility,
  pickup: utility,
  sedan,
};
