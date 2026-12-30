export const sequential = {
	description: 'Run linter sequentially. This is useful for keeping the report in order for some rules, but can be slower.',
	required: false,
	type: 'boolean',
	coerce: (sequential: boolean) => sequential,
};
