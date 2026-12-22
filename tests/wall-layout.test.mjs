import test from "node:test";
import assert from "node:assert/strict";
import {
  wallLayout,
  rows,
  restingOffset,
  rowDistance,
} from "../src/wall-layout.js";
import { projects } from "../src/projects.js";
import { positionScreens, relativeAngle } from "../src/theatre.js";

const layout = wallLayout(projects.length);

function buildScreens(geometry) {
  const screens = [];
  for (let col = 0; col < geometry.columns; col++) {
    for (const row of rows) {
      screens.push({
        col,
        row,
        angle: col * geometry.arc,
        button: { style: {}, tabIndex: -1 },
        project: projects[geometry.projectIndex(col, row)],
      });
    }
  }
  return screens;
}

function tabStop(screens) {
  const matches = screens.filter((screen) => screen.button.tabIndex === 0);
  assert.equal(matches.length, 1, "Only one screen should receive Tab");
  const [screen] = matches;
  assert.ok(!screen.button.hidden);
  return screen;
}

test("a missing or fractional project count cannot define a wall", () => {
  for (const value of [0, -2, 1.5, NaN, Infinity, undefined]) {
    assert.throws(() => wallLayout(value), RangeError);
  }
});

test("screen edges meet at the same angle as the cylinder turns", () => {
  // Cover the old wall, the threshold for removing repeated columns,
  // the current collection and sizes with uneven row offsets.
  for (const count of [1, 5, 10, 13, 14, 15, 16, 21]) {
    const geometry = wallLayout(count);
    assert.ok(geometry.columns >= 14);
    assert.equal(geometry.columns % count, 0);
    const halfAngle = Math.atan(geometry.widthRatio / 2);
    const total = geometry.columns * 2 * halfAngle;
    assert.ok(Math.abs(total - 2 * Math.PI) < 1e-10);
    assert.ok(Math.abs(geometry.arc * geometry.columns - 360) < 1e-10);
  }
});

test("each row traverses the catalogue in order through the seam", () => {
  for (const count of [10, 14, 15, 16]) {
    const { columns, projectIndex } = wallLayout(count);
    for (const row of rows) {
      const seen = new Set();
      for (let col = -1; col < columns; col++) {
        const index = projectIndex(col, row);
        assert.ok(index >= 0 && index < count);
        assert.equal(projectIndex(col + 1, row), (index + 1) % count);
        assert.equal(projectIndex(col + columns, row), index);
        seen.add(index);
      }
      assert.equal(seen.size, count);
    }
  }
});

test("five adjacent columns include the full catalogue", () => {
  const { projectIndex } = wallLayout(15);
  for (let center = 0; center < 15; center++) {
    const visible = new Set();
    for (let col = center - 2; col <= center + 2; col++) {
      for (const row of rows) {
        visible.add(projectIndex(col, row));
      }
    }
    assert.equal(visible.size, 15);
  }
});

test("a keyboard step and its inverse restore every physical screen", () => {
  const pairs = [
    ["ArrowLeft", "ArrowRight"],
    ["ArrowUp", "ArrowDown"],
  ];
  for (const { col, row } of buildScreens(layout)) {
    const start = { col, row };
    for (const [forward, reverse] of pairs) {
      const next = layout.adjacent(start, forward);
      assert.notDeepEqual(next, start);
      assert.ok(rows.includes(next.row));
      assert.ok(next.col >= 0 && next.col < layout.columns);
      assert.deepEqual(layout.adjacent(next, reverse), start);
    }
  }
});

test("horizontal and vertical navigation wrap independently", () => {
  const start = { col: 0, row: -1 };
  assert.deepEqual(layout.adjacent(start, "ArrowUp"), { col: 0, row: 2 });
  assert.deepEqual(layout.adjacent(start, "ArrowLeft"), {
    col: layout.columns - 1,
    row: -1,
  });
  for (const key of ["Tab", "Enter", "Escape", " ", "Home"]) {
    assert.equal(layout.adjacent(start, key), null);
  }
});

test("the first tab stop follows the camera through full rotations", () => {
  const screens = buildScreens(layout);
  for (const turn of [-720, 0, 360, 1080]) {
    for (let col = 0; col < layout.columns; col++) {
      const angle = turn + (col + 0.4) * layout.arc;
      positionScreens(screens, angle, null, 0);
      const current = tabStop(screens);
      assert.equal(current.col, col);
      assert.equal(current.row, 0);
      assert.equal(current.project, projects[col % projects.length]);
    }
  }
});

test("jumping to a distant selection retires the hidden tab stop", () => {
  const screens = buildScreens(layout);
  positionScreens(screens, 0, null, 0);
  const start = tabStop(screens);
  positionScreens(screens, 180, null, 0);
  assert.ok(start.button.hidden);
  assert.equal(start.button.tabIndex, -1);
  assert.notEqual(tabStop(screens), start);
});

test("each selected screen moves to the middle row and above its neighbors", () => {
  const screens = buildScreens(layout);
  for (const selected of screens) {
    positionScreens(screens, selected.angle, selected, selected.row);
    assert.equal(tabStop(screens), selected);
    const column = screens.filter((item) => item.col === selected.col);
    const positions = new Set();
    for (const screen of column) {
      const { transform, zIndex } = screen.button.style;
      const match = transform.match(
        /translateY\(calc\((-?\d+) \* var\(--row-height\)\)\)/,
      );
      assert.ok(match);
      positions.add(Number(match[1]));
      if (screen === selected) {
        assert.equal(Number(match[1]), 0);
        assert.equal(zIndex, "4");
      } else {
        assert.equal(zIndex, "1");
      }
    }
    assert.deepEqual(positions, new Set([-2, -1, 0, 1]));
  }
});

test("moving between the last and first columns takes the shorter arc", () => {
  const last = (layout.columns - 1) * layout.arc;
  assert.ok(Math.abs(relativeAngle(-last) - layout.arc) < 1e-8);
  assert.ok(Math.abs(relativeAngle(last) + layout.arc) < 1e-8);
});

test("the resting wall balances four rows around the viewing axis", () => {
  assert.deepEqual(
    rows.map((row) => rowDistance(row, restingOffset)),
    [-1.5, -0.5, 0.5, 1.5],
  );
  const screens = buildScreens(layout);
  positionScreens(screens, 0, null, restingOffset);
  const center = tabStop(screens);
  assert.equal(center.project, projects[0]);
  assert.equal(center.row, 0);
});

test("keyboard moves between the outer rows travel one panel", () => {
  for (const row of rows) {
    const current = { row, col: 0 };
    const above = layout.adjacent(current, "ArrowUp");
    const below = layout.adjacent(current, "ArrowDown");
    assert.equal(rowDistance(above.row, row), -1);
    assert.equal(rowDistance(below.row, row), 1);
  }
});

test("the row wrap stays stable through repeated turns in either direction", () => {
  for (const row of rows) {
    for (const turns of [-17, -3, 0, 3, 17]) {
      const offset = row + rows.length * turns;
      assert.equal(rowDistance(row, offset), 0);
      assert.equal(rowDistance(row, offset - 0.125), 0.125);
      assert.equal(rowDistance(row, offset + 0.125), -0.125);
    }
  }
});

test("no repeated project in the central three columns", () => {
  for (let center = 0; center < layout.columns; center++) {
    const names = new Set();
    for (const row of rows) {
      for (const col of [center - 1, center, center + 1]) {
        const index = layout.projectIndex(col, row);
        names.add(projects[index].title);
      }
    }
    assert.equal(names.size, rows.length * 3);
  }
});
