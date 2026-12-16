// A shuffled bag: finish a cycle before repeating, including across cycle boundaries.
window.createSceneRotation = function (names, random = Math.random) {
  let remaining = [];
  let last = null;
  return {
    take(eligible) {
      if (!remaining.length) {
        remaining = [...names];
        for (let i = remaining.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
        }
      }
      const index = remaining.findIndex(name => eligible.includes(name) && name !== last);
      // Wait for a suitable section instead of repeating an available animation.
      if (index < 0) return null;
      last = remaining.splice(index, 1)[0];
      return last;
    }
  };
};
