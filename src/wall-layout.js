// Each column is tangent to a circle. Only small collections need repeated
// columns to avoid a sharp bend between adjacent panels.
export function wallLayout(size) {
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new RangeError("The project wall needs at least one project");
  }
  const columns = size * Math.ceil(14 / size);
  const arc = 360 / columns;
  const stride = Math.max(1, Math.floor(size / 3));
  const widthRatio = 2 * Math.tan(Math.PI / columns);

  function wrap(value, count) {
    return ((value % count) + count) % count;
  }

  function projectIndex(column, row) {
    return wrap(column + row * stride, size);
  }

  // Keep horizontal movement within the same row. The top and bottom
  // screens wrap like the physical rows as the selected one comes forward.
  function adjacent(screen, key) {
    const { col, row } = screen;
    switch (key) {
      case "ArrowLeft":
        return { col: wrap(col - 1, columns), row };
      case "ArrowRight":
        return { col: wrap(col + 1, columns), row };
      case "ArrowUp":
        return { col, row: row === -1 ? 1 : row - 1 };
      case "ArrowDown":
        return { col, row: row === 1 ? -1 : row + 1 };
      default:
        return null;
    }
  }

  return { columns, arc, stride, widthRatio, projectIndex, adjacent };
}
