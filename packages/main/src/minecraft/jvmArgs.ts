
const MEMORY_FLAG = /^-Xm[sx]|-XX:(?:Max|Initial|Min)HeapSize|-XX:(?:Max|Min)RAMPercentage/;

export function stripMemoryArgs(args: string[]): string[] {
  return args.filter((arg) => !MEMORY_FLAG.test(arg));
}
