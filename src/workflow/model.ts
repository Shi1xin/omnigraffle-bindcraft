import { z } from "zod";

export const WorkflowColorSchema = z
  .object({
    r: z.number().min(0).max(1),
    g: z.number().min(0).max(1),
    b: z.number().min(0).max(1),
    a: z.number().min(0).max(1).optional(),
  })
  .describe("RGBA color with components from 0 to 1");

export const WorkflowPointSchema = z.object({
  x: z.number(),
  y: z.number(),
});

export const WorkflowStyleSchema = z.object({
  fill_color: WorkflowColorSchema.nullable().optional(),
  stroke_color: WorkflowColorSchema.nullable().optional(),
  text_color: WorkflowColorSchema.nullable().optional(),
  stroke_thickness: z.number().positive().optional(),
  text_size: z.number().positive().optional(),
  font_name: z.string().optional(),
  text_alignment: z.enum(["left", "center", "right"]).optional(),
  corner_radius: z.number().min(0).optional(),
  rotation: z.number().optional(),
  shadow: z.boolean().optional(),
  dashed: z.boolean().optional(),
});

const WorkflowSolidSchema = z.object({
  id: z.string().min(1),
  text: z.string().optional(),
  shape_type: z.string().default("Rectangle"),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  style: WorkflowStyleSchema.optional(),
  name: z.string().optional(),
  layer_index: z.number().int().min(0).optional(),
  magnets: z.array(WorkflowPointSchema).optional(),
});

export const WorkflowGroupSchema = WorkflowSolidSchema.extend({
  text: z.string().optional(),
});

export const WorkflowNodeSchema = WorkflowSolidSchema.extend({
  text: z.string().default(""),
});

export const WorkflowRoutingModeSchema = z.enum(["auto", "explicit", "preserve_manual"]);

export const WorkflowEdgeSchema = z
  .object({
    id: z.string().min(1),
    source_id: z.string().min(1),
    target_id: z.string().min(1),
    label: z.string().optional(),
    head_type: z.string().optional(),
    tail_type: z.string().optional(),
    line_type: z.enum(["straight", "curved", "orthogonal", "bezier", "auto"]).optional(),
    routing_mode: WorkflowRoutingModeSchema.optional().describe(
      "auto recalculates the route on every apply; explicit reapplies points; preserve_manual keeps later canvas edits",
    ),
    source_magnet: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("1-based magnet index on the source shape; 0 uses automatic attachment"),
    target_magnet: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("1-based magnet index on the target shape; 0 uses automatic attachment"),
    stroke_color: WorkflowColorSchema.nullable().optional(),
    stroke_thickness: z.number().positive().optional(),
    dashed: z.boolean().optional(),
    points: z.array(WorkflowPointSchema).min(2).optional(),
  })
  .superRefine((edge, context) => {
    if (edge.routing_mode === "explicit" && edge.points === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["points"],
        message: "routing_mode explicit requires points",
      });
    }
    if (edge.routing_mode === "auto" && edge.points !== undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["points"],
        message: "routing_mode auto calculates points and cannot include explicit points",
      });
    }
  });

export const WorkflowFreeLineSchema = z
  .object({
    id: z.string().min(1),
    points: z.array(WorkflowPointSchema).min(2),
    source_id: z.string().min(1).optional(),
    target_id: z.string().min(1).optional(),
    source_magnet: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("1-based magnet index when the free-line tail is anchored to source_id"),
    target_magnet: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("1-based magnet index when the free-line head is anchored to target_id"),
    head_type: z.string().optional(),
    tail_type: z.string().optional(),
    line_type: z.enum(["straight", "curved", "orthogonal", "bezier"]).optional(),
    stroke_color: WorkflowColorSchema.nullable().optional(),
    stroke_thickness: z.number().positive().optional(),
    corner_radius: z.number().min(0).optional(),
    dashed: z.boolean().optional(),
  })
  .superRefine((line, context) => {
    if (line.source_magnet !== undefined && line.source_id === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["source_magnet"],
        message: "source_magnet requires source_id",
      });
    }
    if (line.target_magnet !== undefined && line.target_id === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["target_magnet"],
        message: "target_magnet requires target_id",
      });
    }
  });

export const WorkflowImageSchema = z.object({
  id: z.string().min(1),
  asset_path: z.string().min(1),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  rotation: z.number().optional(),
  opacity: z.number().min(0).max(1).optional(),
  name: z.string().optional(),
  layer_index: z.number().int().min(0).optional(),
});

export const WorkflowVectorSchema = z.object({
  id: z.string().min(1),
  asset_path: z.string().min(1),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  rotation: z.number().optional(),
  opacity: z.number().min(0).max(1).optional(),
  fill_color: WorkflowColorSchema.nullable().optional(),
  stroke_color: WorkflowColorSchema.nullable().optional(),
  stroke_thickness: z.number().min(0).optional(),
  name: z.string().optional(),
  layer_index: z.number().int().min(0).optional(),
});

export const WorkflowModelSchema = z.object({
  version: z.literal(1).default(1),
  name: z.string().optional(),
  canvas_size: z
    .object({
      width: z.number().positive(),
      height: z.number().positive(),
    })
    .optional(),
  groups: z.array(WorkflowGroupSchema).default([]),
  nodes: z.array(WorkflowNodeSchema).default([]),
  edges: z.array(WorkflowEdgeSchema).default([]),
  free_lines: z.array(WorkflowFreeLineSchema).default([]),
  images: z.array(WorkflowImageSchema).default([]),
  vectors: z.array(WorkflowVectorSchema).default([]),
});

export type WorkflowColor = z.infer<typeof WorkflowColorSchema>;
export type WorkflowGroup = z.infer<typeof WorkflowGroupSchema>;
export type WorkflowNode = z.infer<typeof WorkflowNodeSchema>;
export type WorkflowEdge = z.infer<typeof WorkflowEdgeSchema>;
export type WorkflowRoutingMode = z.infer<typeof WorkflowRoutingModeSchema>;
export type WorkflowFreeLine = z.infer<typeof WorkflowFreeLineSchema>;
export type WorkflowImage = z.infer<typeof WorkflowImageSchema>;
export type WorkflowVector = z.infer<typeof WorkflowVectorSchema>;
export type WorkflowModel = z.infer<typeof WorkflowModelSchema>;
