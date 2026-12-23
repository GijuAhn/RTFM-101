// Independent acceptance counts. Do not derive missing levels from the catalog under test.
export const expectedLevels = { T: 28, G: 14, S: 16, D: 20, N: 20, Q: 40 }
export const maxLevel = Math.max(...Object.values(expectedLevels))
export const expectedTotal = Object.values(expectedLevels).reduce((n, v) => n + 9 * v, 0)
