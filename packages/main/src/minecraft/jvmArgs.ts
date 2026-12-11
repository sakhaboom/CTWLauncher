/**
 * Память игры задаёт только ползунок (xmcl подставляет -Xms/-Xmx из maxMemory).
 * Всё, что приходит из шаблона JVM-аргументов или из поля «Аргументы JVM»,
 * может содержать свой -Xmx и молча перебить выбранный объём: JVM берёт
 * последний -Xmx в командной строке. Такие флаги вырезаем.
 */
const MEMORY_FLAG = /^-Xm[sx]|-XX:(?:Max|Initial|Min)HeapSize|-XX:(?:Max|Min)RAMPercentage/;

export function stripMemoryArgs(args: string[]): string[] {
  return args.filter((arg) => !MEMORY_FLAG.test(arg));
}
