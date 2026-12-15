import { models } from './fleet.js';

// Distances are metres along the lane, increasing in the direction of travel.
// Each exit feeds the same lane's upstream entrance at the far boundary.
const halfRoad = 70,
  stopLine = -21.6;
export const hz = 60;
const green = 9 * hz,
  amber = 2.5 * hz,
  halfCycle = green + amber + 2.5 * hz;
export function phaseAt(ticks) {
  const elapsed = ticks % halfCycle;
  const eastWest = ticks % (2 * halfCycle) < halfCycle;
  const on = elapsed < green ? 'green' : elapsed < green + amber ? 'amber' : 'red';
  const toEnd = elapsed < green ? green : elapsed < green + amber ? green + amber : halfCycle * 2;
  return {
    ew: eastWest ? on : 'red',
    ns: eastWest ? 'red' : on,
    ewLeft: Math.ceil((eastWest ? toEnd - elapsed : halfCycle - elapsed) / hz),
    nsLeft: Math.ceil((!eastWest ? toEnd - elapsed : halfCycle - elapsed) / hz),
  };
}

export function traffic(fleet) {
  const lanes = Array.from({ length: 16 }, () => []);
  const cars = fleet.map((config, i) => {
    const lane = i % 16,
      row = Math.floor(i / 16);
    const axis = lane % 2 === 0 ? 'ew' : 'ns',
      sign = lane % 4 < 2 ? 1 : -1;
    const offset = sign * (Math.floor(lane / 4) + 0.5) * 3.6;
    const car = {
      id: i,
      config,
      axis,
      sign,
      offset,
      length: models[config.type].length / 1000,
      yaw: axis === 'ew' ? (sign === 1 ? Math.PI : 0) : (sign * Math.PI) / 2,
      s: -24.7 - 7.1 * row - 0.08 * (lane % 7),
      v: 0,
      travel: 0,
      speed: 10.7 + ((i * 47) % 19) * 0.16,
      accel: 2.59 + ((i * 13) % 17) * 0.066,
      passed: 0,
      committed: false,
    };
    lanes[lane].push(car);
    return car;
  });
  // The first four lanes have seven vehicles, one per approach.
  const sim = { cars, ticks: 0, passed: 0, lights: phaseAt(0), step };
  function step() {
    const lights = sim.lights;
    // Update all target speeds against the same snapshot of the lead vehicles.
    for (const lane of lanes) {
      const color = lights[lane[0].axis];
      for (let j = 0; j < lane.length; j++) {
        const c = lane[j],
          leader = lane[(j + lane.length - 1) % lane.length];
        let delta = leader.s - c.s;
        if (delta < 0) delta += 2 * halfRoad;
        const gap = delta - (c.length + leader.length) * 0.5;
        const brake = 4.5;
        const margin = 1.35;
        // Braking-distance rule with a moving time gap. Followers start in
        // sequence when the lead car has opened a gap, even on a green light.
        const headway = brake * 0.64;
        const safe =
          Math.sqrt(leader.v ** 2 + 2 * brake * Math.max(0, gap - margin) + headway ** 2) - headway;
        let target = Math.min(c.speed, safe);
        const toLine = Math.max(0, stopLine - c.s - c.length * 0.5);
        // Decide only when yellow begins. Re-evaluating every step would let
        // an approaching vehicle commit mid-braking and enter on red.
        if (
          color === 'amber' &&
          sim.ticks % halfCycle === green &&
          toLine < c.v ** 2 / (2 * brake) + 0.12 * c.v &&
          c.v > 1
        )
          c.committed = true;
        const stopping = color !== 'green' && c.s + c.length * 0.5 <= stopLine + 1e-6 && !c.committed;
        if (stopping) {
          target = Math.min(target, Math.sqrt(2 * brake * toLine));
        }
        c.next = Math.max(0, Math.min(c.v + c.accel / hz, Math.max(c.v - 5.1 / hz, target)));
        if (stopping) c.next = Math.min(c.next, toLine * hz);
        c.next = Math.min(c.next, Math.max(0, gap - margin) * hz);
      }
    }
    for (const c of cars) {
      c.v = c.next;
      const end = 15.2 + c.length * 0.5;
      const ds = c.v / hz;
      if (c.s < end && c.s + ds >= end) {
        c.passed++;
        sim.passed++;
      }
      c.s += ds;
      c.travel += ds;
      if (c.s >= halfRoad) {
        c.s -= 2 * halfRoad;
        c.committed = false;
      }
    }
    sim.lights = phaseAt(++sim.ticks);
  }
  // Start with one direction already flowing and the other waiting at red.
  for (let i = 0; i < 5.8 * hz; i++) step();
  sim.passed = 0;
  for (const c of cars) c.passed = 0;
  return sim;
}
