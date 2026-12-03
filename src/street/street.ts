import type { Street } from './types.ts'
import data from './street.json'

// JSON arrays infer as number[][]; the build script guarantees the tuple shape.
export const street = data as unknown as Street
