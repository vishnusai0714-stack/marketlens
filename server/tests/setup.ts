import { afterAll } from 'vitest';
import { prisma } from '../src/lib/prisma.js';

// Close the pg pool once each test file finishes so Vitest exits cleanly.
afterAll(async () => {
  await prisma.$disconnect();
});
