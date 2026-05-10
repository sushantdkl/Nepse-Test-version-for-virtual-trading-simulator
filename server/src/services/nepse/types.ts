export type MarketPhase = "Open" | "Closed" | "Pre-open" | "Unknown";

export interface NepseStock {
	symbol: string;
	name: string;
	longName: string;
	sector: string;
	ltp: number;
	open: number;
	high: number;
	low: number;
	volume: number;
	change: number;
	percentChange: number;
	previousClose: number;
	lastUpdated: string;
	source: string;
	isFallback?: boolean;
	regularMarketPrice: number;
	regularMarketPreviousClose: number;
	regularMarketChangePercent: number;
}

export interface NepseHistoricalPoint {
	timestamp: number;
	open: number;
	high: number;
	low: number;
	close: number;
	volume: number;
	isFallback?: boolean;
}

export interface NepseMarketStatus {
	status: MarketPhase;
	isOpen: boolean;
	timezone: string;
	localTime: string;
	tradingDay: boolean;
	preOpenTime: string;
	openTime: string;
	closeTime: string;
	source: string;
	message: string;
}

export interface NepseInsight {
	symbol: string;
	overall: "Bullish" | "Bearish" | "Neutral";
	score: number;
	warning: string;
	factors: {
		priceTrend: string;
		volumeTrend: string;
		volatility: string;
		sectorMovement: string;
		newsSentiment: string;
	};
	lastUpdated: string;
}

export interface NepseNewsItem {
	title: string;
	description: string;
	publishedAt: string;
	source: string;
	sourceUrl: string;
	symbols: string[];
	isFallback?: boolean;
}
