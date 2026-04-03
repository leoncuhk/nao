import z from 'zod/v3';

export const ChartTypeEnum = z.enum([
	'bar',
	'stacked_bar',
	'line',
	'area',
	'stacked_area',
	'pie',
	'kpi_card',
	'scatter',
	'radar',
]);

export const XAxisTypeEnum = z.enum(['date', 'number', 'category']);

export const SeriesConfigSchema = z
	.object({
		data_key: z.string().describe('Column name from SQL result to plot.').optional(),
		color: z.string().describe('CSS color (defaults to theme colors).').optional().default('auto'),
		label: z.string().describe('Label to display in the legend.').optional(),
	})
	.passthrough()
	.transform((s): { data_key: string; color: string; label?: string } => {
		const raw = s as Record<string, unknown>;
		// LLMs sometimes send "column" or "key" instead of "data_key"
		const dataKey = s.data_key || (raw.column as string) || (raw.key as string) || '';
		// LLMs sometimes send "name" instead of "label"
		const label = s.label || (raw.name as string | undefined);
		return { data_key: dataKey, color: s.color, ...(label ? { label } : {}) };
	})
	.refine((s) => s.data_key !== '', { message: 'data_key (or column) is required' });

export const InputSchema = z.object({
	query_id: z.string().describe("The id of a previous `execute_sql` tool call's output to get data from."),
	chart_type: z
		.string()
		.describe('Type of chart to display.')
		.transform((v) => {
			// Map unsupported chart types to closest supported type
			const valid = ['bar', 'stacked_bar', 'line', 'pie', 'kpi_card'];
			if (valid.includes(v)) {
				return v as z.infer<typeof ChartTypeEnum>;
			}
			// "composed" / "combo" → "bar" (most versatile fallback)
			return 'bar' as z.infer<typeof ChartTypeEnum>;
		}),
	x_axis_key: z.string().describe('Column name for X-axis/category labels.'),
	x_axis_type: z
		.string()
		.nullable()
		.describe(
			'Use "date" only when x-axis values parse as JS Date (YYYY-MM-DD). Use "category" for quarter_ending, fiscal periods, or labels. Use "number" for numeric x-axis.',
		)
		.transform((v) => {
			const valid = ['date', 'number', 'category'];
			if (v && valid.includes(v)) {
				return v as z.infer<typeof XAxisTypeEnum>;
			}
			return 'category' as z.infer<typeof XAxisTypeEnum>;
		}),
	series: z
		.array(SeriesConfigSchema)
		.min(1)
		.describe('Columns to plot as data series (at least one series required).'),
	title: z
		.string()
		.describe(
			'A concise and descriptive title of what the chart shows. Do not include the type of chart in the title or other chart configurations.',
		),
});

export const OutputSchema = z.object({
	_version: z.literal('1').optional(),
	success: z.boolean(),
	error: z.string().optional(),
});

export type ChartType = z.infer<typeof ChartTypeEnum>;
export type XAxisType = z.infer<typeof XAxisTypeEnum>;
export type SeriesConfig = z.infer<typeof SeriesConfigSchema>;
export type Input = z.infer<typeof InputSchema>;
export type Output = z.infer<typeof OutputSchema>;
