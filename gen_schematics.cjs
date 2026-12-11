const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const nbt = require("prismarine-nbt");

function schematic(name, w, h, l, build) {
  const palette = ["minecraft:air"];
  const index = new Map([["minecraft:air", 0]]);
  const blocks = new Array(w * h * l).fill(0);

  const set = (x, y, z, state) => {
    if (x < 0 || y < 0 || z < 0 || x >= w || y >= h || z >= l) return;
    if (!index.has(state)) {
      index.set(state, palette.length);
      palette.push(state);
    }
    blocks[(y * l + z) * w + x] = index.get(state);
  };

  build(set);

  const paletteTag = { type: "compound", value: {} };
  for (const [state, idx] of index.entries()) {
    paletteTag.value[state] = { type: "int", value: idx };
  }

  const root = {
    type: "compound",
    name: "",
    value: {
      Width: { type: "short", value: w },
      Height: { type: "short", value: h },
      Length: { type: "short", value: l },
      PaletteMax: { type: "int", value: palette.length },
      Palette: paletteTag,
      BlockData: { type: "byteArray", value: blocks },
      BlockEntities: { type: "list", value: { type: "compound", value: [] } },
      Offset: { type: "intArray", value: [0, 0, 0] },
      Metadata: {
        type: "compound",
        value: {
          WEOffsetX: { type: "int", value: 0 },
          WEOffsetY: { type: "int", value: 0 },
          WEOffsetZ: { type: "int", value: 0 },
        },
      },
      DataVersion: { type: "int", value: 3465 },
      Version: { type: "int", value: 2 },
    },
  };

  const out = zlib.gzipSync(nbt.writeUncompressed(root, "big"));
  const pathOut = path.join("C:/Users/drots/MCreatorWorkspaces/ctw/run/schematics", name);
  fs.writeFileSync(pathOut, out);
  const pathClient = path.join("C:/Users/drots/Desktop/1/test-client/.minecraft/schematics", name);
  fs.mkdirSync(path.dirname(pathClient), { recursive: true });
  fs.writeFileSync(pathClient, out);
  console.log(name, w + "x" + h + "x" + l, "palette", palette.length, "bytes", blocks.length);
}

// ==================== НЕФТЯНАЯ ВЫШКА 9x9x9 ====================
schematic("oil_derrick.schem", 9, 9, 9, (set) => {
  for (let x = 0; x < 9; x++) for (let z = 0; z < 9; z++) set(x, 0, z, "minecraft:stone_bricks");
  for (let y = 1; y <= 5; y++) {
    for (const [x, z] of [[1, 1], [7, 1], [1, 7], [7, 7]]) {
      set(x, y, z, y % 2 === 0 ? "minecraft:iron_block" : "minecraft:dark_oak_log[axis=y]");
    }
  }
  for (let x = 1; x <= 7; x++) for (let z = 1; z <= 7; z++) set(x, 5, z, "minecraft:dark_oak_planks");
  for (let x = 2; x <= 6; x++) {
    set(x, 5, 1, "minecraft:iron_bars");
    set(x, 5, 7, "minecraft:iron_bars");
    set(1, 5, x, "minecraft:iron_bars");
    set(7, 5, x, "minecraft:iron_bars");
  }
  for (let y = 6; y <= 8; y++) {
    const r = 8 - y;
    for (let x = 4 - r; x <= 4 + r; x++) {
      for (let z = 4 - r; z <= 4 + r; z++) {
        if (x === 4 - r || x === 4 + r || z === 4 - r || z === 4 + r) {
          set(x, y, z, y === 8 ? "minecraft:iron_block" : "minecraft:iron_bars");
        }
      }
    }
  }
  set(4, 6, 4, "minecraft:redstone_block");
  set(4, 9, 4, "minecraft:lantern[hanging=false,waterlogged=false]");
});

// ==================== НПЗ 11x7x11 ====================
schematic("refinery.schem", 11, 7, 11, (set) => {
  for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++) set(x, 0, z, "minecraft:stone_bricks");

  const tank = (cx, cz) => {
    for (let y = 1; y <= 4; y++) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
          if (edge) set(cx + dx, y, cz + dz, "minecraft:iron_block");
        }
      }
    }
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) set(cx + dx, 4, cz + dz, "minecraft:iron_block");
      }
    }
  };
  tank(3, 3);
  tank(7, 7);

  for (let x = 1; x <= 9; x++) set(x, 5, 1, "minecraft:copper_block");
  for (let x = 1; x <= 9; x++) set(x, 5, 9, "minecraft:copper_block");
  for (let z = 1; z <= 9; z++) set(1, 5, z, "minecraft:copper_block");
  for (let z = 1; z <= 9; z++) set(9, 5, z, "minecraft:copper_block");
  for (let x = 2; x <= 8; x++) set(x, 5, 5, "minecraft:iron_bars");
  set(5, 6, 5, "minecraft:lantern[hanging=false,waterlogged=false]");
  set(5, 1, 5, "minecraft:blast_furnace[facing=north,lit=false]");
  set(6, 1, 5, "minecraft:crafting_table");
});

// ==================== ЗАВОД 15x8x15 ====================
schematic("factory.schem", 15, 8, 15, (set) => {
  for (let x = 0; x < 15; x++) for (let z = 0; z < 15; z++) set(x, 0, z, "minecraft:stone_bricks");
  for (let y = 1; y <= 5; y++) {
    for (let x = 0; x < 15; x++) {
      for (let z = 0; z < 15; z++) {
        const edge = x === 0 || x === 14 || z === 0 || z === 14;
        if (!edge) continue;
        if (y === 3 && (x % 3 === 0 || z % 3 === 0)) set(x, y, z, "minecraft:glass");
        else set(x, y, z, "minecraft:light_gray_concrete");
      }
    }
  }
  for (let x = 0; x < 15; x++) for (let z = 0; z < 15; z++) set(x, 6, z, "minecraft:gray_concrete");
  for (let y = 1; y <= 3; y++) {
    for (let x = 6; x <= 8; x++) set(x, y, 0, "minecraft:air");
  }
  set(2, 1, 12, "minecraft:blast_furnace[facing=north,lit=false]");
  set(3, 1, 12, "minecraft:blast_furnace[facing=north,lit=false]");
  set(6, 1, 12, "minecraft:crafting_table");
  set(7, 1, 12, "minecraft:cauldron");
  for (let x = 2; x <= 12; x += 2) set(x, 5, 7, "minecraft:lantern[hanging=true,waterlogged=false]");
});

// ==================== РАДАР 7x12x7 ====================
schematic("radar.schem", 7, 12, 7, (set) => {
  for (let x = 0; x < 7; x++) for (let z = 0; z < 7; z++) set(x, 0, z, "minecraft:stone_bricks");
  for (let y = 1; y <= 9; y++) {
    for (let x = 2; x <= 4; x++) {
      for (let z = 2; z <= 4; z++) {
        const edge = x === 2 || x === 4 || z === 2 || z === 4;
        if (edge) set(x, y, z, y % 3 === 0 ? "minecraft:iron_block" : "minecraft:light_gray_concrete");
      }
    }
  }
  for (let x = 1; x <= 5; x++) {
    for (let z = 1; z <= 5; z++) {
      const edge = x === 1 || x === 5 || z === 1 || z === 5;
      if (edge) set(x, 10, z, "minecraft:white_concrete");
    }
  }
  set(3, 10, 3, "minecraft:sea_lantern");
  set(3, 11, 3, "minecraft:lightning_rod[facing=up]");
});
