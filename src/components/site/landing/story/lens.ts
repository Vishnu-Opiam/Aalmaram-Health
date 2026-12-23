/** Scroll length of each story stage, in screen heights × 100 (svh). Shared by the markup and the engine. */
export const STORY_LEN = {
  s1: 300,
  s2: 320,
  s3: 430,
  s4: 400,
  s5: 420,
  s6: 320,
  s7: 220,
  get total() {
    return this.s1 + this.s2 + this.s3 + this.s4 + this.s5 + this.s6 + this.s7;
  },
};
