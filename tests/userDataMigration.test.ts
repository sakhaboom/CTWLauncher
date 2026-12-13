import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  LEGACY_USER_DATA_DIR,
  USER_DATA_DIR,
  migrateLegacyUserData,
  moveDataDirectory,
} from "../packages/main/src/services/userDataMigration";

describe("moveDataDirectory", () => {
  let root: string;
  let legacy: string;
  let target: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "ctw-identity-"));
    legacy = path.join(root, LEGACY_USER_DATA_DIR);
    target = path.join(root, USER_DATA_DIR);
    fs.mkdirSync(path.join(legacy, ".minecraft"), { recursive: true });
    fs.writeFileSync(path.join(legacy, "config.json"), "{}");
    fs.writeFileSync(path.join(legacy, ".minecraft", "probe.txt"), "mc");
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("переносит данные старого каталога в новый", () => {
    expect(migrateLegacyUserData(target, legacy)).toBe(true);
    expect(fs.existsSync(legacy)).toBe(false);
    expect(fs.readFileSync(path.join(target, "config.json"), "utf8")).toBe("{}");
    expect(fs.readFileSync(path.join(target, ".minecraft", "probe.txt"), "utf8")).toBe("mc");
  });

  it("не трогает данные, если новый каталог уже непустой", () => {
    fs.mkdirSync(target, { recursive: true });
    fs.writeFileSync(path.join(target, "keep.txt"), "new");

    expect(migrateLegacyUserData(target, legacy)).toBe(false);
    expect(fs.existsSync(path.join(legacy, "config.json"))).toBe(true);
    expect(fs.readFileSync(path.join(target, "keep.txt"), "utf8")).toBe("new");
  });

  it("заменяет пустой целевой каталог (создан проверкой на запись)", () => {
    fs.mkdirSync(target, { recursive: true });

    expect(migrateLegacyUserData(target, legacy)).toBe(true);
    expect(fs.readFileSync(path.join(target, "config.json"), "utf8")).toBe("{}");
  });

  it("ничего не делает без старого каталога", () => {
    fs.rmSync(legacy, { recursive: true, force: true });

    expect(migrateLegacyUserData(target, legacy)).toBe(false);
    expect(fs.existsSync(target)).toBe(false);
  });

  it("копирует данные между дисками", () => {
    const otherDrive = path.parse(os.tmpdir()).root === "C:\\" && fs.existsSync("D:\\") ? "D:\\" : null;
    if (!otherDrive) return;

    const crossTarget = fs.mkdtempSync(path.join(otherDrive, "ctw-cross-"));
    try {
      expect(moveDataDirectory(legacy, path.join(crossTarget, "data"))).toBe(true);
      expect(fs.existsSync(legacy)).toBe(false);
      expect(fs.readFileSync(path.join(crossTarget, "data", ".minecraft", "probe.txt"), "utf8")).toBe("mc");
    } finally {
      fs.rmSync(crossTarget, { recursive: true, force: true });
    }
  });
});
