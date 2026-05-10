import { MarketPhase, NepseMarketStatus } from "./types";

const TIMEZONE = process.env.NEPSE_TIMEZONE || "Asia/Kathmandu";
const DEFAULT_TRADING_DAYS = "1,2,3,4,5";
const DEFAULT_PRE_OPEN = "10:30";
const DEFAULT_OPEN = "11:00";
const DEFAULT_CLOSE = "15:00";

const dayMap: Record<string, number> = {
	Sun: 0,
	Mon: 1,
	Tue: 2,
	Wed: 3,
	Thu: 4,
	Fri: 5,
	Sat: 6,
};

const parseMinutes = (time: string): number => {
	const [hour = "0", minute = "0"] = time.split(":");
	return Number(hour) * 60 + Number(minute);
};

const getKathmanduParts = (date = new Date()) => {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: TIMEZONE,
		weekday: "short",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
	}).formatToParts(date);

	const get = (type: string) => parts.find((part) => part.type === type)?.value;
	const hour = Number(get("hour") || 0);
	const minute = Number(get("minute") || 0);
	const second = Number(get("second") || 0);
	const weekday = get("weekday") || "Sun";

	return {
		weekday,
		dayOfWeek: dayMap[weekday] ?? -1,
		minutes: hour * 60 + minute,
		localTime: `${get("year")}-${get("month")}-${get("day")} ${String(hour).padStart(
			2,
			"0",
		)}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`,
	};
};

export const getNepseMarketStatus = (date = new Date()): NepseMarketStatus => {
	const tradingDays = (process.env.NEPSE_TRADING_DAYS || DEFAULT_TRADING_DAYS)
		.split(",")
		.map((day) => Number(day.trim()))
		.filter((day) => Number.isInteger(day));
	const preOpenTime = process.env.NEPSE_PRE_OPEN_TIME || DEFAULT_PRE_OPEN;
	const openTime = process.env.NEPSE_OPEN_TIME || DEFAULT_OPEN;
	const closeTime = process.env.NEPSE_CLOSE_TIME || DEFAULT_CLOSE;

	const kathmandu = getKathmanduParts(date);
	const tradingDay = tradingDays.includes(kathmandu.dayOfWeek);
	const preOpenMinutes = parseMinutes(preOpenTime);
	const openMinutes = parseMinutes(openTime);
	const closeMinutes = parseMinutes(closeTime);

	let status: MarketPhase = "Closed";
	if (!Number.isFinite(kathmandu.minutes) || kathmandu.dayOfWeek < 0) {
		status = "Unknown";
	} else if (
		tradingDay &&
		kathmandu.minutes >= preOpenMinutes &&
		kathmandu.minutes < openMinutes
	) {
		status = "Pre-open";
	} else if (
		tradingDay &&
		kathmandu.minutes >= openMinutes &&
		kathmandu.minutes < closeMinutes
	) {
		status = "Open";
	}

	return {
		status,
		isOpen: status === "Open",
		timezone: TIMEZONE,
		localTime: kathmandu.localTime,
		tradingDay,
		preOpenTime,
		openTime,
		closeTime,
		source: "schedule",
		message:
			status === "Open"
				? "NEPSE regular market session is open."
				: status === "Pre-open"
					? "NEPSE is in pre-open session."
					: "NEPSE market is closed for simulated trading unless practice mode is enabled.",
	};
};
