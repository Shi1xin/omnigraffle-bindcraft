export interface SvgPoint {
  x: number;
  y: number;
}

export interface SvgSegment {
  start: SvgPoint;
  control1: SvgPoint;
  control2: SvgPoint;
  end: SvgPoint;
}

export interface SvgVectorPath {
  segments: SvgSegment[];
  closed: boolean;
}

export interface SvgVectorAsset {
  view_box: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  paths: SvgVectorPath[];
}

type Matrix = [number, number, number, number, number, number];

const numberPattern = "[-+]?(?:\\d*\\.\\d+|\\d+\\.?)(?:[eE][-+]?\\d+)?";

function point(x: number, y: number): SvgPoint {
  return { x, y };
}

function add(a: SvgPoint, b: SvgPoint): SvgPoint {
  return point(a.x + b.x, a.y + b.y);
}

function subtract(a: SvgPoint, b: SvgPoint): SvgPoint {
  return point(a.x - b.x, a.y - b.y);
}

function scale(a: SvgPoint, factor: number): SvgPoint {
  return point(a.x * factor, a.y * factor);
}

function distance(a: SvgPoint, b: SvgPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function reflect(control: SvgPoint, around: SvgPoint): SvgPoint {
  return subtract(scale(around, 2), control);
}

function matrixPoint(matrix: Matrix, value: SvgPoint): SvgPoint {
  const [a, b, c, d, e, f] = matrix;
  return point(a * value.x + c * value.y + e, b * value.x + d * value.y + f);
}

function multiply(left: Matrix, right: Matrix): Matrix {
  const [a1, b1, c1, d1, e1, f1] = left;
  const [a2, b2, c2, d2, e2, f2] = right;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}

function parseTransform(transform: string | undefined): Matrix {
  if (!transform) return [1, 0, 0, 1, 0, 0];
  const transformPattern = /([a-z]+)\s*\(([^)]*)\)/gi;
  const result: Matrix = [1, 0, 0, 1, 0, 0];
  let match: RegExpExecArray | null;
  while ((match = transformPattern.exec(transform))) {
    const operation = match[1].toLowerCase();
    const values = match[2]
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    let current: Matrix;
    if (operation === "matrix" && values.length === 6) {
      current = values as Matrix;
    } else if (operation === "translate" && (values.length === 1 || values.length === 2)) {
      current = [1, 0, 0, 1, values[0], values[1] ?? 0];
    } else if (operation === "scale" && (values.length === 1 || values.length === 2)) {
      current = [values[0], 0, 0, values[1] ?? values[0], 0, 0];
    } else if (operation === "rotate" && (values.length === 1 || values.length === 3)) {
      const radians = (values[0] * Math.PI) / 180;
      const cosine = Math.cos(radians);
      const sine = Math.sin(radians);
      current = [cosine, sine, -sine, cosine, 0, 0];
      if (values.length === 3) {
        const around = point(values[1], values[2]);
        result.splice(0, 6, ...multiply(result, [1, 0, 0, 1, around.x, around.y]));
        result.splice(0, 6, ...multiply(result, current));
        result.splice(0, 6, ...multiply(result, [1, 0, 0, 1, -around.x, -around.y]));
        continue;
      }
    } else {
      throw new Error(`Unsupported SVG transform: ${operation}`);
    }
    result.splice(0, 6, ...multiply(result, current));
  }
  return result;
}

function tokenizePath(pathData: string): Array<string | number> {
  const tokens: Array<string | number> = [];
  const tokenPattern = new RegExp(`([a-zA-Z])|(${numberPattern})`, "g");
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(pathData))) {
    tokens.push(match[1] ?? Number(match[2]));
  }
  return tokens;
}

function isCommand(token: string | number | undefined): token is string {
  return typeof token === "string";
}

function parsePath(pathData: string): SvgVectorPath[] {
  const tokens = tokenizePath(pathData);
  const paths: SvgVectorPath[] = [];
  let path: SvgVectorPath = { segments: [], closed: false };
  let index = 0;
  let command = "";
  let current = point(0, 0);
  let subpathStart = point(0, 0);
  let previousCubicControl: SvgPoint | null = null;
  let previousQuadraticControl: SvgPoint | null = null;
  let previousCommand = "";

  const finishPath = () => {
    if (path.segments.length > 0) paths.push(path);
    path = { segments: [], closed: false };
  };

  const readNumber = (): number => {
    const value = tokens[index++];
    if (typeof value !== "number" || Number.isNaN(value)) {
      throw new Error(`Invalid SVG path near token ${String(value)}`);
    }
    return value;
  };

  const readPoint = (relative: boolean): SvgPoint => {
    const next = point(readNumber(), readNumber());
    return relative ? add(current, next) : next;
  };

  const addSegment = (end: SvgPoint, control1: SvgPoint, control2: SvgPoint) => {
    path.segments.push({
      start: current,
      control1,
      control2,
      end,
    });
    current = end;
  };

  while (index < tokens.length) {
    if (isCommand(tokens[index])) {
      const nextCommand = tokens[index++];
      if (!isCommand(nextCommand)) throw new Error("SVG path command token is invalid");
      command = nextCommand;
    }
    if (!command) throw new Error("SVG path is missing a command");
    const absolute = command === command.toUpperCase();
    const operation = command.toUpperCase();

    if (operation === "Z") {
      path.closed = true;
      if (distance(current, subpathStart) > 1e-9) {
        addSegment(subpathStart, current, subpathStart);
      }
      current = subpathStart;
      previousCubicControl = null;
      previousQuadraticControl = null;
      previousCommand = "Z";
      command = "";
      continue;
    }

    if (operation === "M") {
      const next = readPoint(!absolute);
      if (path.segments.length > 0) finishPath();
      current = next;
      subpathStart = next;
      previousCubicControl = null;
      previousQuadraticControl = null;
      previousCommand = "M";
      command = absolute ? "L" : "l";
      continue;
    }

    if (operation === "L") {
      while (index < tokens.length && !isCommand(tokens[index])) {
        const end = readPoint(!absolute);
        addSegment(end, current, end);
        previousCubicControl = null;
        previousQuadraticControl = null;
        previousCommand = "L";
      }
      continue;
    }

    if (operation === "H") {
      while (index < tokens.length && !isCommand(tokens[index])) {
        const x = readNumber() + (absolute ? 0 : current.x);
        const end = point(x, current.y);
        addSegment(end, current, end);
        previousCubicControl = null;
        previousQuadraticControl = null;
        previousCommand = "H";
      }
      continue;
    }

    if (operation === "V") {
      while (index < tokens.length && !isCommand(tokens[index])) {
        const y = readNumber() + (absolute ? 0 : current.y);
        const end = point(current.x, y);
        addSegment(end, current, end);
        previousCubicControl = null;
        previousQuadraticControl = null;
        previousCommand = "V";
      }
      continue;
    }

    if (operation === "C") {
      while (index < tokens.length && !isCommand(tokens[index])) {
        const control1 = readPoint(!absolute);
        const control2 = readPoint(!absolute);
        const end = readPoint(!absolute);
        addSegment(end, control1, control2);
        previousCubicControl = control2;
        previousQuadraticControl = null;
        previousCommand = "C";
      }
      continue;
    }

    if (operation === "S") {
      while (index < tokens.length && !isCommand(tokens[index])) {
        const control1 = previousCommand === "C" || previousCommand === "S"
          ? reflect(previousCubicControl ?? current, current)
          : current;
        const control2 = readPoint(!absolute);
        const end = readPoint(!absolute);
        addSegment(end, control1, control2);
        previousCubicControl = control2;
        previousQuadraticControl = null;
        previousCommand = "S";
      }
      continue;
    }

    if (operation === "Q" || operation === "T") {
      while (index < tokens.length && !isCommand(tokens[index])) {
        const quadraticControl: SvgPoint = operation === "Q"
          ? readPoint(!absolute)
          : previousCommand === "Q" || previousCommand === "T"
            ? reflect(previousQuadraticControl ?? current, current)
            : current;
        const end = readPoint(!absolute);
        const control1 = add(current, scale(subtract(quadraticControl, current), 2 / 3));
        const control2 = add(end, scale(subtract(quadraticControl, end), 2 / 3));
        addSegment(end, control1, control2);
        previousCubicControl = null;
        previousQuadraticControl = quadraticControl;
        previousCommand = operation;
      }
      continue;
    }

    if (operation === "A") {
      throw new Error("SVG arc commands are not supported; convert arcs to cubic paths first");
    }

    throw new Error(`Unsupported SVG path command: ${operation}`);
  }

  finishPath();
  return paths;
}

function attribute(tag: string, name: string): string | undefined {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*["']([^"']*)["']`, "i"));
  return match?.[1];
}

function parseViewBox(svg: string): SvgVectorAsset["view_box"] {
  const tag = svg.match(/<svg\b[^>]*>/i)?.[0];
  const value = tag ? attribute(tag, "viewBox") : undefined;
  const values = value?.trim().split(/[\s,]+/).map(Number);
  if (!values || values.length !== 4 || values.some((item) => !Number.isFinite(item))) {
    throw new Error("SVG asset must define a numeric viewBox");
  }
  const [x, y, width, height] = values;
  if (width <= 0 || height <= 0) throw new Error("SVG viewBox must have positive dimensions");
  return { x, y, width, height };
}

function transformPath(path: SvgVectorPath, matrix: Matrix): SvgVectorPath {
  return {
    closed: path.closed,
    segments: path.segments.map((segment) => ({
      start: matrixPoint(matrix, segment.start),
      control1: matrixPoint(matrix, segment.control1),
      control2: matrixPoint(matrix, segment.control2),
      end: matrixPoint(matrix, segment.end),
    })),
  };
}

export function parseSvgVector(svg: string): SvgVectorAsset {
  const view_box = parseViewBox(svg);
  const paths: SvgVectorPath[] = [];
  const pathTags = svg.match(/<path\b[^>]*>/gi) ?? [];
  for (const tag of pathTags) {
    const data = attribute(tag, "d");
    if (!data) continue;
    const matrix = parseTransform(attribute(tag, "transform"));
    paths.push(...parsePath(data).map((path) => transformPath(path, matrix)));
  }
  if (paths.length === 0) throw new Error("SVG asset contains no path data");
  return { view_box, paths };
}
