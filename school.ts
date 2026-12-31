import { Kite, clamp, dt, wrap } from "./flight";
import type { Vector3 } from "three";
export const lessons = [
  ["Launch", "ઉડાન", "Keep the kite aloft for 3 seconds.", "૩ સેકન્ડ પતંગ ઉડાવો."],
  [
    "Steering",
    "દિશા",
    "Drag right until the kite moves 4 m.",
    "પતંગ ૪ મીટર ખસે ત્યાં સુધી જમણે ખેંચો.",
  ],
  [
    "Wind",
    "પવન",
    "Steer against the wind arrow for 1 second.",
    "પવનના તીરથી વિરુદ્ધ ૧ સેકન્ડ વાળો.",
  ],
  [
    "Tension",
    "તાણ",
    "Tap Pull, then let go to ease tension.",
    "થોડું ખેંચો અને તાણ ઘટાડવા છોડો.",
  ],
  [
    "Kheench",
    "ખેંચ",
    "Hold Pull during contact for 0.2 s.",
    "પેંચ થાય ત્યારે ૦.૨ સેકન્ડ ખેંચો.",
  ],
  [
    "Dheel",
    "ઢીલ",
    "Hold Release during contact for 0.4 s.",
    "પેંચ થાય ત્યારે ૦.૪ સેકન્ડ ઢીલ આપો.",
  ],
  [
    "Escape",
    "બચાવ",
    "At contact, steer left to separate the lines.",
    "પેંચ થાય ત્યારે ડાબે વાળી દોરી છોડાવો.",
  ],
  [
    "Recovery",
    "પુનઃપ્રાપ્તિ",
    "Hold ↷ one full turn, then release to level out.",
    "↷ દબાવી એક ચક્ર ફેરવો અને પછી છોડો.",
  ],
];
export class Lesson {
  progress = 0;
  engaged = false;
  constructor(public id: number) {}
  tick(k: Kite, w: Vector3, steer: number, touching: boolean) {
    this.engaged ||= touching;
    switch (this.id) {
      case 0:
        this.progress += dt / 3;
        break;
      case 1:
        this.progress = steer > 0.1 ? clamp(k.p.x / 4, 0, 1) : 0;
        break;
      case 2:
        if (steer * w.x < -0.25) this.progress += dt;
        break;
      case 3:
        if (k.speed > 0) this.progress = 0.5;
        if (this.progress && k.action === 0 && k.tension < 2.5)
          this.progress = 1;
        break;
      case 4:
        if (touching && k.speed > 0) this.progress += dt / 0.2;
        break;
      case 5:
        if (touching && k.speed < 0) this.progress += dt / 0.4;
        break;
      case 6:
        if (this.engaged && !touching && steer < -0.2) this.progress += dt * 3;
        break;
      case 7:
        if (k.turns)
          this.progress =
            Math.abs(wrap(k.heading)) < 0.15 && Math.abs(k.spin) < 0.45
              ? 1
              : 0.75;
    }
    return this.progress >= 1 && k.p.y > 0 && k.strain < 1 && k.wear < 1;
  }
}
export const rivals = [
  ["Beginner", "શિખાઉ"],
  ["Puller", "ખેંચવીર"],
  ["Releaser", "ઢીલવીર"],
  ["Hunter", "શિકારી"],
  ["Defender", "રક્ષક"],
  ["Trickster", "ચાલબાજ"],
  ["Wind reader", "પવન નિષ્ણાત"],
  ["Ustad", "ઉસ્તાદ"],
];
export function duelPilot(
  id: number,
  k: Kite,
  a: Kite,
  t: number,
  contactTime: number,
  w: Vector3,
) {
  const lag = [1.85, 0.31, 0.32, 0.23, 0.28, 0.25, 0.19, 0.12][id];
  const ready = contactTime > lag;
  const danger = k.strain > 0.48 || k.tension > 3.3;
  const reach =
    id === 3 ? 4 : id === 4 && k.wear > 0.34 && Math.sin(t * 2) > 0.2 ? -3 : 8;
  const aim = a.p.x + a.v.x * id * 0.052 - k.side * reach;
  let turn =
    (aim - k.p.x - 0.4 * k.v.x) / 9 + Math.sin(t * 1.7) * (0.12 - 0.014 * id);
  let act = 0;
  switch (id) {
    case 0:
      act = ready ? 1 : 0;
      break;
    case 1:
      act = ready && contactTime % 0.73 < 0.48 ? 1 : 0;
      break;
    case 2:
      act = ready ? -1 : 0;
      break;
    case 3:
      act = ready ? 1 : k.p.y > a.p.y + 1 ? -1 : 0;
      break;
    case 4:
      act = ready ? (a.speed > 0 ? -1 : 1) : 0;
      break;
    case 5:
      turn += 0.38 * Math.sin(4 * t);
      act = ready ? (Math.sin(7 * t) < 0 ? -1 : 1) : 0;
      break;
    case 6:
      turn -= 0.09 * w.x;
      act = ready ? (w.length() > 8.6 ? -1 : 1) : 0;
      break;
    case 7:
      turn -= 0.07 * w.x;
      act = ready ? (a.speed < 0 || w.length() < 9 ? 1 : -1) : 0;
  }
  if (danger) act = -1;
  if (k.length > 62 && act < 0) act = 0;
  if (k.length < 16 && act > 0) act = -1;
  return [clamp(turn), act] as const;
}
