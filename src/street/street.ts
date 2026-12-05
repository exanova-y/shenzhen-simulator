import { enclose } from './torusClosure.ts'
import type { Street } from './types.ts'
import data from './street.json'

// JSON arrays infer as number[][]; the build script guarantees the tuple shape.
// Buildings the torus's seams would cut open are cut back and closed first (closure.ts).
export const street = enclose(data as unknown as Street)
