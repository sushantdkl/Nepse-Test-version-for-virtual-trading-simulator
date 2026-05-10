const amountFormatter = new Intl.NumberFormat("en-NP", {
	maximumFractionDigits: 2,
	minimumFractionDigits: 0,
});

const compactFormatter = new Intl.NumberFormat("en-NP", {
	notation: "compact",
	maximumFractionDigits: 2,
});

export const formatNpr = (value: number) => `Rs. ${amountFormatter.format(value || 0)}`;

export const formatCompact = (value: number) => compactFormatter.format(value || 0);

export const formatPercent = (value: number, digits = 2) =>
	`${value > 0 ? "+" : ""}${(value || 0).toFixed(digits)}%`;

export const formatNepalDateTime = (value: string | number | Date) =>
	new Intl.DateTimeFormat("en-NP", {
		timeZone: "Asia/Kathmandu",
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));
