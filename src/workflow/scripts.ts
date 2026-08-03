import type { WorkflowModel } from "./model.js";
import type { SvgVectorAsset } from "./svg.js";

export const WORKFLOW_ID_KEY = "bindcraft.diagramId";
export const WORKFLOW_ROLE_KEY = "bindcraft.workflowRole";
export const WORKFLOW_VECTOR_ASSET_KEY = "bindcraft.vectorAssetPath";
export const WORKFLOW_VECTOR_BOUNDS_KEY = "bindcraft.vectorBounds";
export const WORKFLOW_ROUTING_MODE_KEY = "bindcraft.routingMode";

function encodedModel(model: WorkflowModel): string {
  return JSON.stringify(model);
}

export function buildWorkflowSnapshotScript(canvasIndex?: number): string {
  const canvasExpression =
    canvasIndex === undefined
      ? [
          "var cnvs = (function(){",
          "  try { var selected = document.windows[0].selection.canvas; if (selected) return selected; } catch(e){}",
          "  return document.portfolio.canvases[0];",
          "})();",
        ].join("\n")
      : `var cnvs = document.portfolio.canvases[${canvasIndex}];`;

  return `
${canvasExpression}
var workflowIdKey = ${JSON.stringify(WORKFLOW_ID_KEY)};
var workflowRoleKey = ${JSON.stringify(WORKFLOW_ROLE_KEY)};
var workflowRoutingModeKey = ${JSON.stringify(WORKFLOW_ROUTING_MODE_KEY)};

function readUserData(graphic) {
  try {
    var data = graphic.userData;
    if (data && typeof data === "object") return data;
  } catch (e) {}
  return {};
}

function stableId(graphic) {
  var data = readUserData(graphic);
  return data[workflowIdKey] || null;
}

function roleOf(graphic) {
  var data = readUserData(graphic);
  return data[workflowRoleKey] || null;
}

function colorInfo(color) {
  try {
    if (!color) return null;
    return { r: color.red, g: color.green, b: color.blue, a: color.alpha };
  } catch (e) {
    return null;
  }
}

function geometryInfo(graphic) {
  return {
    x: graphic.geometry.origin.x,
    y: graphic.geometry.origin.y,
    width: graphic.geometry.size.width,
    height: graphic.geometry.size.height,
  };
}

function enumName(value) {
  try {
    var text = String(value);
    var marker = text.lastIndexOf(": ");
    if (marker >= 0 && text.charAt(text.length - 1) === "]") return text.substring(marker + 2, text.length - 1);
    return text;
  } catch (e) {
    return null;
  }
}

function enumKey(value) {
  var name = enumName(value);
  return name ? name.toLowerCase() : null;
}

function graphicInfo(graphic, parentId) {
  var info = {
    runtime_id: graphic.id,
    stable_id: stableId(graphic),
    role: roleOf(graphic),
    name: graphic.name,
    text: graphic.text,
    geometry: geometryInfo(graphic),
    fill_color: colorInfo(graphic.fillColor),
    stroke_color: colorInfo(graphic.strokeColor),
    text_color: colorInfo(graphic.textColor),
    stroke_thickness: graphic.strokeThickness,
    dashed: enumKey(graphic.strokePattern) ? enumKey(graphic.strokePattern).indexOf("dash") >= 0 : false,
    is_image: false,
    is_vector: false,
    layer: graphic.layer ? graphic.layer.name : null,
    parent_runtime_id: parentId || null,
  };

  try { info.is_image = !!graphic.image; } catch (e) {}
  try { info.is_vector = roleOf(graphic) === "vector"; } catch (e) {}

  if (graphic instanceof Shape) {
    info.type = "Shape";
    info.shape_type = graphic.shape;
    info.font_name = graphic.fontName;
    info.text_size = graphic.textSize;
    info.text_alignment = enumKey(graphic.textHorizontalAlignment);
    info.rotation = graphic.rotation;
    info.magnets = graphic.magnets.map(function(point) { return { x: point.x, y: point.y }; });
  } else if (graphic instanceof Line) {
    var lineData = readUserData(graphic);
    info.type = "Line";
    info.line_type = enumKey(graphic.lineType);
    info.routing_mode = lineData[workflowRoutingModeKey] || null;
    info.head_type = graphic.headType;
    info.tail_type = graphic.tailType;
    info.points = graphic.points.map(function(point) { return { x: point.x, y: point.y }; });
    info.bezier_points = graphic.bezierPoints.map(function(point) { return { x: point.x, y: point.y }; });
    info.corner_radius = graphic.cornerRadius;
    info.source_magnet = graphic.tailMagnet;
    info.target_magnet = graphic.headMagnet;
    info.source_runtime_id = graphic.tail ? graphic.tail.id : null;
    info.target_runtime_id = graphic.head ? graphic.head.id : null;
    info.source_stable_id = graphic.tail ? stableId(graphic.tail) : null;
    info.target_stable_id = graphic.head ? stableId(graphic.head) : null;
  } else if (graphic instanceof Group) {
    info.type = "Group";
    info.children = graphic.graphics.map(function(child) {
      return graphicInfo(child, graphic.id);
    });
  } else {
    info.type = "Other";
  }
  return info;
}

var graphics = cnvs.graphics.map(function(graphic) { return graphicInfo(graphic, null); });
JSON.stringify({
  version: 1,
  canvas: { index: ${canvasIndex === undefined ? "null" : String(canvasIndex)}, name: cnvs.name, width: cnvs.size.width, height: cnvs.size.height },
  layers: cnvs.layers.map(function(layer, index) {
    return { index: index, name: layer.name, visible: layer.visible, locked: layer.locked };
  }),
  graphics: graphics,
});
`.trim();
}

export function buildWorkflowApplyScript(
  model: WorkflowModel,
  mode: "upsert" | "replace_owned",
  canvasIndex?: number,
  assetData: Record<string, string> = {},
  vectorData: Record<string, SvgVectorAsset> = {},
): string {
  const canvasExpression =
    canvasIndex === undefined
      ? [
          "var cnvs = (function(){",
          "  try { var selected = document.windows[0].selection.canvas; if (selected) return selected; } catch(e){}",
          "  return document.portfolio.canvases[0];",
          "})();",
        ].join("\n")
      : `var cnvs = document.portfolio.canvases[${canvasIndex}];`;

  return `
var model = ${encodedModel(model)};
var assetData = ${JSON.stringify(assetData)};
var vectorData = ${JSON.stringify(vectorData)};
${canvasExpression}
var workflowIdKey = ${JSON.stringify(WORKFLOW_ID_KEY)};
var workflowRoleKey = ${JSON.stringify(WORKFLOW_ROLE_KEY)};
var workflowVectorAssetKey = ${JSON.stringify(WORKFLOW_VECTOR_ASSET_KEY)};
var workflowVectorBoundsKey = ${JSON.stringify(WORKFLOW_VECTOR_BOUNDS_KEY)};
var workflowRoutingModeKey = ${JSON.stringify(WORKFLOW_ROUTING_MODE_KEY)};
var existing = {};
var itemByStableId = {};
var created = [];
var updated = [];
var removed = [];
var errors = [];

function readUserData(graphic) {
  try {
    var data = graphic.userData;
    if (data && typeof data === "object") return data;
  } catch (e) {}
  return {};
}

function stableId(graphic) {
  var data = readUserData(graphic);
  return data[workflowIdKey] || null;
}

function roleOf(graphic) {
  var data = readUserData(graphic);
  return data[workflowRoleKey] || null;
}

function indexExisting() {
  for (var i = 0; i < cnvs.graphics.length; i++) {
    var graphic = cnvs.graphics[i];
    var id = stableId(graphic);
    if (id) existing[id] = graphic;
  }
}

function color(value) {
  if (!value) return null;
  return Color.RGB(value.r, value.g, value.b, value.a === undefined ? 1 : value.a);
}

function has(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function setMetadata(graphic, id, role) {
  graphic.setUserData(workflowIdKey, id);
  graphic.setUserData(workflowRoleKey, role);
}

function applyStyle(graphic, style) {
  if (!style) return;
  if (has(style, "fill_color")) graphic.fillColor = style.fill_color ? color(style.fill_color) : null;
  if (has(style, "stroke_color")) graphic.strokeColor = style.stroke_color ? color(style.stroke_color) : null;
  if (has(style, "text_color")) graphic.textColor = style.text_color ? color(style.text_color) : null;
  if (style.stroke_thickness !== undefined) graphic.strokeThickness = style.stroke_thickness;
  if (style.text_size !== undefined) graphic.textSize = style.text_size;
  if (style.font_name !== undefined) graphic.fontName = style.font_name;
  if (style.corner_radius !== undefined) graphic.cornerRadius = style.corner_radius;
  if (style.rotation !== undefined) graphic.rotation = style.rotation;
  if (style.shadow !== undefined) graphic.shadowColor = style.shadow ? Color.RGB(0, 0, 0, 0.25) : null;
  if (style.dashed !== undefined) graphic.strokePattern = style.dashed ? StrokeDash.all[1] : StrokeDash.all[0];
  if (style.text_alignment !== undefined) {
    var alignment = { left: HorizontalTextAlignment.Left, center: HorizontalTextAlignment.Center, right: HorizontalTextAlignment.Right };
    graphic.textHorizontalAlignment = alignment[style.text_alignment];
  }
}

function applySolid(item, role) {
  var graphic = existing[item.id];
  if (graphic && graphic instanceof Line) {
    graphic.remove();
    graphic = null;
  }
  if (!graphic) {
    graphic = cnvs.newShape();
    created.push(item.id);
  } else {
    updated.push(item.id);
  }
  graphic.geometry = new Rect(item.x, item.y, item.width, item.height);
  graphic.shape = item.shape_type || "Rectangle";
  if (item.text !== undefined) graphic.text = item.text;
  if (item.name !== undefined) graphic.name = item.name;
  if (item.layer_index !== undefined && cnvs.layers[item.layer_index]) graphic.layer = cnvs.layers[item.layer_index];
  if (item.magnets !== undefined) graphic.magnets = item.magnets.map(function(point) { return new Point(point.x, point.y); });
  applyStyle(graphic, item.style);
  setMetadata(graphic, item.id, role);
  existing[item.id] = graphic;
  itemByStableId[item.id] = graphic;
  return graphic;
}

function applyEdge(edge) {
  var source = itemByStableId[edge.source_id] || existing[edge.source_id];
  var target = itemByStableId[edge.target_id] || existing[edge.target_id];
  if (!source || !target) {
    errors.push({ id: edge.id, error: "source_or_target_not_found", source_id: edge.source_id, target_id: edge.target_id });
    return;
  }
  function magnetCount(graphic) {
    try { return graphic.magnets.length; } catch (e) { return 0; }
  }
  function validateMagnet(graphic, value, endpoint) {
    if (value === undefined || value <= magnetCount(graphic)) return true;
    errors.push({ id: edge.id, error: "magnet_not_found", endpoint: endpoint, magnet: value, available: magnetCount(graphic) });
    return false;
  }
  if (!validateMagnet(source, edge.source_magnet, "source") || !validateMagnet(target, edge.target_magnet, "target")) return;
  var line = existing[edge.id];
  if (line && (!(line instanceof Line) || line.tail !== source || line.head !== target)) {
    line.remove();
    line = null;
  }
  var isNewLine = !line;
  if (!line) {
    line = cnvs.connect(source, target);
    created.push(edge.id);
  } else {
    updated.push(edge.id);
  }
  if (edge.label !== undefined) line.text = edge.label;
  line.headType = edge.head_type === undefined ? "FilledArrow" : edge.head_type;
  line.tailType = edge.tail_type === undefined ? "" : edge.tail_type;
  if (edge.stroke_color !== undefined) line.strokeColor = edge.stroke_color ? color(edge.stroke_color) : null;
  if (edge.stroke_thickness !== undefined) line.strokeThickness = edge.stroke_thickness;
  if (edge.dashed !== undefined) line.strokePattern = edge.dashed ? StrokeDash.all[1] : StrokeDash.all[0];
  line.shadowColor = null;
  if (edge.source_magnet !== undefined) line.tailMagnet = edge.source_magnet;
  if (edge.target_magnet !== undefined) line.headMagnet = edge.target_magnet;

  function centerOf(graphic) {
    var geometry = graphic.geometry;
    return new Point(geometry.x + geometry.width / 2, geometry.y + geometry.height / 2);
  }
  function explicitMagnetPoint(graphic, magnetIndex) {
    if (!magnetIndex) return null;
    var magnet = graphic.magnets[magnetIndex - 1];
    if (!magnet) return null;
    var geometry = graphic.geometry;
    return new Point(
      geometry.x + geometry.width / 2 + magnet.x * geometry.width,
      geometry.y + geometry.height / 2 + magnet.y * geometry.height,
    );
  }
  function automaticAnchor(graphic, other) {
    var geometry = graphic.geometry;
    var center = centerOf(graphic);
    var otherCenter = centerOf(other);
    var deltaX = otherCenter.x - center.x;
    var deltaY = otherCenter.y - center.y;
    if (Math.abs(deltaY) >= Math.abs(deltaX)) {
      return new Point(center.x, deltaY >= 0 ? geometry.y + geometry.height : geometry.y);
    }
    return new Point(deltaX >= 0 ? geometry.x + geometry.width : geometry.x, center.y);
  }
  function endpoint(graphic, other, magnetIndex) {
    return explicitMagnetPoint(graphic, magnetIndex) || automaticAnchor(graphic, other);
  }
  function compactPoints(points) {
    var compacted = [];
    points.forEach(function(point) {
      var previous = compacted[compacted.length - 1];
      if (!previous || previous.x !== point.x || previous.y !== point.y) compacted.push(point);
    });
    return compacted;
  }
  function orthogonalPoints(src, dst, sourceMagnet, targetMagnet) {
    var start = endpoint(src, dst, sourceMagnet);
    var end = endpoint(dst, src, targetMagnet);
    var sourceGeometry = src.geometry;
    var targetGeometry = dst.geometry;
    if (targetGeometry.y >= sourceGeometry.y + sourceGeometry.height || sourceGeometry.y >= targetGeometry.y + targetGeometry.height) {
      var routeY = start.y + (end.y - start.y) / 2;
      return compactPoints([start, new Point(start.x, routeY), new Point(end.x, routeY), end]);
    }
    if (targetGeometry.x >= sourceGeometry.x + sourceGeometry.width || sourceGeometry.x >= targetGeometry.x + targetGeometry.width) {
      var routeX = start.x + (end.x - start.x) / 2;
      return compactPoints([start, new Point(routeX, start.y), new Point(routeX, end.y), end]);
    }
    return compactPoints([start, end]);
  }
  var useOrthogonalRoute = edge.line_type === "orthogonal";
  var selectedAutoLineType = null;
  function chooseAutoLineType(src, dst) {
    var sourceGeometry = src.geometry;
    var targetGeometry = dst.geometry;
    var sourceCenterX = sourceGeometry.x + sourceGeometry.width / 2;
    var sourceCenterY = sourceGeometry.y + sourceGeometry.height / 2;
    var targetCenterX = targetGeometry.x + targetGeometry.width / 2;
    var targetCenterY = targetGeometry.y + targetGeometry.height / 2;
    var deltaX = Math.abs(sourceCenterX - targetCenterX);
    var deltaY = Math.abs(sourceCenterY - targetCenterY);
    if (targetCenterY < sourceCenterY - 10) return LineType.Curved;
    if (deltaX < 60 || deltaY < 30) return LineType.Straight;
    return LineType.Orthogonal;
  }
  if (edge.line_type === "auto") {
    selectedAutoLineType = chooseAutoLineType(source, target);
    useOrthogonalRoute = selectedAutoLineType === LineType.Orthogonal;
  }
  if (edge.line_type === "straight") line.lineType = LineType.Straight;
  if (edge.line_type === "curved") line.lineType = LineType.Curved;
  if (edge.line_type === "orthogonal") line.lineType = LineType.Orthogonal;
  if (edge.line_type === "bezier") line.lineType = LineType.Bezier;
  if (edge.line_type === "auto") line.lineType = selectedAutoLineType;
  var routingMode = edge.routing_mode || (edge.points !== undefined ? "explicit" : "preserve_manual");
  var sourceMagnet = edge.source_magnet === undefined ? line.tailMagnet : edge.source_magnet;
  var targetMagnet = edge.target_magnet === undefined ? line.headMagnet : edge.target_magnet;
  if (routingMode === "explicit") {
    line.points = edge.points.map(function(point) { return new Point(point.x, point.y); });
  } else if (routingMode === "auto") {
    if (useOrthogonalRoute) {
      line.points = orthogonalPoints(source, target, sourceMagnet, targetMagnet);
    } else {
      line.points = [endpoint(source, target, sourceMagnet), endpoint(target, source, targetMagnet)];
    }
  } else if (isNewLine && edge.points !== undefined) {
    line.points = edge.points.map(function(point) { return new Point(point.x, point.y); });
  } else if (isNewLine && useOrthogonalRoute) {
    line.points = orthogonalPoints(source, target, sourceMagnet, targetMagnet);
  }
  line.hopType = HopType.None;
  line.setUserData(workflowRoutingModeKey, routingMode);
  setMetadata(line, edge.id, "edge");
  existing[edge.id] = line;
  itemByStableId[edge.id] = line;
}

function applyFreeLine(item) {
  var source = item.source_id ? (itemByStableId[item.source_id] || existing[item.source_id]) : null;
  var target = item.target_id ? (itemByStableId[item.target_id] || existing[item.target_id]) : null;
  if (item.source_id && !source) {
    errors.push({ id: item.id, error: "source_not_found", source_id: item.source_id });
    return;
  }
  if (item.target_id && !target) {
    errors.push({ id: item.id, error: "target_not_found", target_id: item.target_id });
    return;
  }
  function magnetCount(graphic) {
    try { return graphic.magnets.length; } catch (e) { return 0; }
  }
  function validateMagnet(graphic, value, endpoint) {
    if (!graphic || value === undefined || value <= magnetCount(graphic)) return true;
    errors.push({ id: item.id, error: "magnet_not_found", endpoint: endpoint, magnet: value, available: magnetCount(graphic) });
    return false;
  }
  if (!validateMagnet(source, item.source_magnet, "source") || !validateMagnet(target, item.target_magnet, "target")) return;
  var line = existing[item.id];
  if (line && (!(line instanceof Line) || line.tail !== source || line.head !== target)) {
    line.remove();
    line = null;
  }
  if (!line) {
    line = cnvs.newLine();
    created.push(item.id);
  } else {
    updated.push(item.id);
  }
  if (source) {
    line.tail = source;
    line.tailMagnet = item.source_magnet === undefined ? 0 : item.source_magnet;
  }
  if (target) {
    line.head = target;
    line.headMagnet = item.target_magnet === undefined ? 0 : item.target_magnet;
  }
  line.points = item.points.map(function(point) { return new Point(point.x, point.y); });
  line.headType = item.head_type === undefined ? "FilledArrow" : item.head_type;
  line.tailType = item.tail_type === undefined ? "" : item.tail_type;
  if (item.stroke_color !== undefined) line.strokeColor = item.stroke_color ? color(item.stroke_color) : null;
  if (item.stroke_thickness !== undefined) line.strokeThickness = item.stroke_thickness;
  if (item.corner_radius !== undefined) line.cornerRadius = item.corner_radius;
  if (item.dashed !== undefined) line.strokePattern = item.dashed ? StrokeDash.all[1] : StrokeDash.all[0];
  line.shadowColor = null;
  if (item.line_type === "straight") line.lineType = LineType.Straight;
  if (item.line_type === "curved") line.lineType = LineType.Curved;
  if (item.line_type === "orthogonal") line.lineType = LineType.Orthogonal;
  if (item.line_type === "bezier") line.lineType = LineType.Bezier;
  line.hopType = HopType.None;
  setMetadata(line, item.id, "line");
  existing[item.id] = line;
  itemByStableId[item.id] = line;
}

function applyImage(item) {
  var graphic = existing[item.id];
  if (graphic && !(graphic instanceof Shape)) {
    graphic.remove();
    graphic = null;
  }
  if (!graphic) {
    graphic = cnvs.newShape();
    created.push(item.id);
  } else {
    updated.push(item.id);
  }
  graphic.geometry = new Rect(item.x, item.y, item.width, item.height);
  graphic.text = "";
  graphic.strokeThickness = 0;
  graphic.strokeColor = null;
  graphic.fillColor = null;
  graphic.shadowColor = null;
  if (assetData[item.asset_path]) {
    graphic.image = addImage(Data.fromBase64(assetData[item.asset_path]));
    graphic.imageSizing = ImageSizing.Stretched;
  } else {
    errors.push({ id: item.id, error: "asset_not_loaded", asset_path: item.asset_path });
  }
  if (item.rotation !== undefined) graphic.rotation = item.rotation;
  if (item.opacity !== undefined) graphic.opacity = item.opacity;
  if (item.name !== undefined) graphic.name = item.name;
  if (item.layer_index !== undefined && cnvs.layers[item.layer_index]) graphic.layer = cnvs.layers[item.layer_index];
  setMetadata(graphic, item.id, "image");
  existing[item.id] = graphic;
  itemByStableId[item.id] = graphic;
}

function vectorPoint(value, item, asset) {
  var x = item.x + ((value.x - asset.view_box.x) / asset.view_box.width) * item.width;
  var y = item.y + ((value.y - asset.view_box.y) / asset.view_box.height) * item.height;
  var angle = ((item.rotation || 0) * Math.PI) / 180;
  if (angle === 0) return new Point(x, y);
  var centerX = item.x + item.width / 2;
  var centerY = item.y + item.height / 2;
  var deltaX = x - centerX;
  var deltaY = y - centerY;
  return new Point(
    centerX + deltaX * Math.cos(angle) - deltaY * Math.sin(angle),
    centerY + deltaX * Math.sin(angle) + deltaY * Math.cos(angle),
  );
}

function applyVector(item) {
  var asset = vectorData[item.asset_path];
  if (!asset || !asset.paths || asset.paths.length === 0) {
    errors.push({ id: item.id, error: "vector_asset_not_loaded", asset_path: item.asset_path });
    return;
  }
  var previous = existing[item.id];
  var targetBounds = JSON.stringify({
    renderer_version: 3,
    x: item.x,
    y: item.y,
    width: item.width,
    height: item.height,
    rotation: item.rotation || 0,
    fill_color: item.fill_color,
    stroke_color: item.stroke_color,
    stroke_thickness: item.stroke_thickness,
  });
  if (previous && roleOf(previous) === "vector") {
    var previousData = readUserData(previous);
    if (previousData[workflowVectorAssetKey] === item.asset_path && previousData[workflowVectorBoundsKey] === targetBounds) {
      if (item.name !== undefined) previous.name = item.name;
      setMetadata(previous, item.id, "vector");
      existing[item.id] = previous;
      itemByStableId[item.id] = previous;
      updated.push(item.id);
      return;
    }
  }
  if (previous) previous.remove();
  var fill = has(item, "fill_color")
    ? (item.fill_color ? color(item.fill_color) : null)
    : Color.RGB(0.1333333333, 0.1333333333, 0.1333333333, 1);
  var stroke = has(item, "stroke_color") ? (item.stroke_color ? color(item.stroke_color) : null) : null;
  var strokeThickness = item.stroke_thickness === undefined ? 0 : item.stroke_thickness;
  var children = asset.paths.map(function(path, pathIndex) {
    if (!path.closed) {
      var line = cnvs.newLine();
      var anchors = [vectorPoint(path.segments[0].start, item, asset)];
      path.segments.forEach(function(segment) {
        anchors.push(vectorPoint(segment.end, item, asset));
      });
      line.points = anchors;
      line.lineType = LineType.Bezier;
      var bezierPoints = [
        anchors[0],
        vectorPoint(path.segments[0].control1, item, asset),
      ];
      for (var segmentIndex = 1; segmentIndex < path.segments.length; segmentIndex += 1) {
        bezierPoints.push(anchors[segmentIndex]);
        bezierPoints.push(vectorPoint(path.segments[segmentIndex - 1].control2, item, asset));
        bezierPoints.push(vectorPoint(path.segments[segmentIndex].control1, item, asset));
      }
      bezierPoints.push(anchors[anchors.length - 1]);
      bezierPoints.push(vectorPoint(path.segments[path.segments.length - 1].control2, item, asset));
      line.bezierPoints = bezierPoints;
      line.headType = "None";
      line.tailType = "None";
      line.hopType = HopType.None;
      line.strokeColor = stroke;
      line.strokeThickness = strokeThickness;
      line.strokeJoin = LineJoin.Miter;
      line.strokeCap = LineCap.Butt;
      line.shadowColor = null;
      if (item.opacity !== undefined) line.opacity = item.opacity;
      line.name = (item.name || item.id) + ":path:" + pathIndex;
      if (item.layer_index !== undefined && cnvs.layers[item.layer_index]) line.layer = cnvs.layers[item.layer_index];
      return line;
    }
    var shape = cnvs.newShape();
    shape.shape = "Bezier";
    var controls = [];
    path.segments.forEach(function(segment) {
      controls.push(vectorPoint(segment.start, item, asset));
      controls.push(vectorPoint(segment.control1, item, asset));
      controls.push(vectorPoint(segment.control2, item, asset));
    });
    shape.shapeControlPoints = controls;
    shape.fillColor = fill;
    shape.strokeColor = stroke;
    shape.strokeThickness = strokeThickness;
    shape.shadowColor = null;
    if (item.opacity !== undefined) shape.opacity = item.opacity;
    shape.name = (item.name || item.id) + ":path:" + pathIndex;
    if (item.layer_index !== undefined && cnvs.layers[item.layer_index]) shape.layer = cnvs.layers[item.layer_index];
    return shape;
  });
  var graphic = children.length === 1 ? children[0] : new Group(children);
  if (item.name !== undefined) graphic.name = item.name;
  if (item.opacity !== undefined) graphic.opacity = item.opacity;
  if (item.layer_index !== undefined && cnvs.layers[item.layer_index]) graphic.layer = cnvs.layers[item.layer_index];
  graphic.setUserData(workflowVectorAssetKey, item.asset_path);
  graphic.setUserData(workflowVectorBoundsKey, targetBounds);
  setMetadata(graphic, item.id, "vector");
  existing[item.id] = graphic;
  itemByStableId[item.id] = graphic;
  (previous ? updated : created).push(item.id);
}

indexExisting();
if (model.canvas_size) cnvs.size = new Size(model.canvas_size.width, model.canvas_size.height);
if (model.name) cnvs.name = model.name;

var desired = {};
model.groups.forEach(function(group) { desired[group.id] = true; applySolid(group, "group"); });
model.nodes.forEach(function(node) { desired[node.id] = true; applySolid(node, "node"); });
model.edges.forEach(function(edge) { desired[edge.id] = true; applyEdge(edge); });
(model.free_lines || []).forEach(function(line) { desired[line.id] = true; applyFreeLine(line); });
(model.images || []).forEach(function(image) { desired[image.id] = true; applyImage(image); });
(model.vectors || []).forEach(function(vector) { desired[vector.id] = true; applyVector(vector); });

if (${JSON.stringify(mode)} === "replace_owned") {
  for (var pass = 0; pass < 2; pass++) {
    for (var i = cnvs.graphics.length - 1; i >= 0; i--) {
      var graphic = cnvs.graphics[i];
      var id = stableId(graphic);
      var role = roleOf(graphic);
      if (id && !desired[id] && ((pass === 0 && role === "edge") || (pass === 1 && role !== "edge"))) {
        removed.push(id);
        graphic.remove();
      }
    }
  }
}

JSON.stringify({
  version: 1,
  canvas: { name: cnvs.name, width: cnvs.size.width, height: cnvs.size.height },
  created: created,
  updated: updated,
  removed: removed,
  errors: errors,
});
`.trim();
}
