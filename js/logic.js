function checkSequence(expected, actual) {
  if (!Array.isArray(expected) || !Array.isArray(actual)) {
    return false;
  }

  if (expected.length === 0 || actual.length === 0) {
    return false;
  }

  if (expected.length !== actual.length) {
    return false;
  }

  for (let i = 0; i < expected.length; i += 1) {
    if (expected[i] !== actual[i]) {
      return false;
    }
  }

  return true;
}
