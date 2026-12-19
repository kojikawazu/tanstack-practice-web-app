import { z } from 'zod';
import {
  SORT_DIRECTIONS,
  TASK_PRIORITY,
  TASK_SORT_FIELDS,
  TASK_STATUS,
} from './enums';

export const taskStatusSchema = z.enum(TASK_STATUS);
export const taskPrioritySchema = z.enum(TASK_PRIORITY);

/**
 * 作成・更新で共通の検証ルール（docs/06 のバリデーション表に一致）。
 * 既定値はここに書かない。Zod 4 では .default() 付きの項目は .partial() 後も
 * 既定値が補われ、部分更新で未指定の項目まで既定値に上書きされてしまうため。
 */
const taskFieldsSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().max(2000),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  // ISO 8601 日付文字列（任意）。null で「期限なし」。
  dueDate: z.iso.datetime({ offset: true }).nullable(),
});

/** タスク作成の入力。未指定の項目は既定値で補う */
export const createTaskSchema = taskFieldsSchema.extend({
  description: taskFieldsSchema.shape.description.default(''),
  status: taskFieldsSchema.shape.status.default('todo'),
  priority: taskFieldsSchema.shape.priority.default('medium'),
  dueDate: taskFieldsSchema.shape.dueDate.default(null),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

/** タスク更新（部分更新）。未指定の項目は undefined のままで、変更しないことを表す */
export const updateTaskSchema = taskFieldsSchema.partial();
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

/**
 * 一覧クエリ。ソート・フィルタ・カーソルページング。
 * TanStack Router の validateSearch と api の zValidator('query') で共有する。
 */
export const taskQuerySchema = z.object({
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  sortField: z.enum(TASK_SORT_FIELDS).default('createdAt'),
  sortDir: z.enum(SORT_DIRECTIONS).default('desc'),
  /** カーソル: 前ページ最後の `${sortValue}|${id}`（複合キーでタイブレーク） */
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type TaskQuery = z.infer<typeof taskQuerySchema>;

/** フィルタ・ソートのみ（cursor/limit を除いた URL 保持用） */
export const taskFiltersSchema = taskQuerySchema.pick({
  status: true,
  priority: true,
  sortField: true,
  sortDir: true,
});
export type TaskFilters = z.infer<typeof taskFiltersSchema>;
