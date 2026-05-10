export type MarketPhase = "Open" | "Closed" | "Pre-open" | "Unknown";
export type NepseSourceStatus = "live" | "cached" | "fallback" | "unavailable";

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
	sourceStatus?: NepseSourceStatus;
	isFallback?: boolean;
	regularMarketPrice: number;
	regularMarketPreviousClose: number;
	regularMarketChangePercent: number;
	investmentValue?: number;
	currentValue?: number;
	profitLoss?: number;
	returnPercentage?: number;
	purchasePrice?: number;
	purchaseDate?: Date;
	quantity?: number;
}

export interface MarketStatus {
	status: MarketPhase;
	isOpen: boolean;
	timezone: string;
	localTime: string;
	tradingDay: boolean;
	preOpenTime: string;
	openTime: string;
	closeTime: string;
	source: string;
	sourceStatus?: NepseSourceStatus;
	message: string;
}

export interface PortfolioSummary {
	totalInvestment: number;
	currentValue: number;
	portfolioValue: number;
	portfolioPrevCloseValue: number;
	profitLoss: number;
	returnPercentage: number;
	availableBalance: number;
	cash: number;
	startingBalance: number;
	currency: "NPR";
	positions: NepseStock[];
}

export interface Insight {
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
