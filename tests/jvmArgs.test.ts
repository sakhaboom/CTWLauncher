import { describe, expect, it } from "vitest";
import { stripMemoryArgs } from "../packages/main/src/minecraft/jvmArgs";

describe("stripMemoryArgs", () => {
  it("вырезает -Xmx и -Xms из шаблона аргументов", () => {
    expect(stripMemoryArgs(["-Xmx8G", "-Xms1G", "-XX:+UseG1GC"])).toEqual(["-XX:+UseG1GC"]);
  });

  it("вырезает флаги размера кучи", () => {
    const result = stripMemoryArgs([
      "-XX:MaxHeapSize=4g",
      "-XX:InitialHeapSize=2g",
      "-XX:MaxRAMPercentage=75",
      "-Dfile.encoding=UTF-8",
    ]);
    expect(result).toEqual(["-Dfile.encoding=UTF-8"]);
  });

  it("не трогает остальные аргументы", () => {
    const args = ["-Djava.library.path=natives", "-cp", "libraries/*"];
    expect(stripMemoryArgs(args)).toEqual(args);
  });
});
