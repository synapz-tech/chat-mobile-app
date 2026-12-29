// Upstream specs cover the voice calls that production builds ship turned off.
process.env.EXPO_PUBLIC_VOICE_CALLS_ENABLED = 'true';

module.exports = {
  preset: 'jest-expo',
  moduleDirectories: ['node_modules', 'src'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '/.claude/worktrees/'],
};
