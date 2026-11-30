// A small seeded PRNG (xorshift128+) so every ?shot= render is identical,
// seeded by seed=? in the URL.

export function createRng(seed = 1) {
  let s0 = seed >>> 0;
  let s1 = 0x9e3779b9;
  if (s0 === 0) s0 = 1;
  return {
    next() {
      s0 >>>= 0;
      s1 >>>= 0;
      s0 ^= s0 << 23;
      s0 >>>= 0;
      s0 ^= s0 >> 17;
      s0 >>>= 0;
      s0 ^= s1;
      s0 ^= s1 >> 26;
      s0 >>>= 0;
      const t = s0;
      s0 = s1;
      s1 = t;
      return (s0 >>> 0) / 4294967296;
    },
    range(min, max) {
      return min + this.next() * (max - min);
    },
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },
    pick(list) {
      return list[this.int(0, list.length - 1)];
    },
  };
}
