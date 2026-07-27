/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  // ./tests holds the vitest-based environment-injectable HTTP suite (`npm test`)
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/tests/'],
  transform: {
    // '^.+\\.[tj]sx?$' to process js/ts with `ts-jest`
    // '^.+\\.m?[tj]sx?$' to process js/ts/mjs/mts with `ts-jest`
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        // ts-jest configuration goes here
        tsconfig: './tsconfigs/tsconfig.test.json',
      },
    ],
  },
};
