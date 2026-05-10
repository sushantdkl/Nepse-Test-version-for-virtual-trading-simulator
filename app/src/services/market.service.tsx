import api from "./api.service";
import { Insight, MarketStatus, NepseSourceStatus, NepseStock } from "../types/market";

export interface NewsItem {
	title: string;
	description: string;
	publishedAt: string;
	symbols: string[];
	source: string;
	sourceUrl: string;
	isFallback?: boolean;
}

export interface Competition {
	_id: string;
	name: string;
	description: string;
	startDate: string;
	endDate: string;
	startingBalance: number;
	status: "scheduled" | "active" | "completed";
	leaderboard: LeaderboardUser[];
	winner: LeaderboardUser | null;
	rankBasis: "returnPercentage";
}

export interface LeaderboardUser {
	username: string;
	value: number;
	portfolioValue: number;
	startingBalance: number;
	returnPercentage: number;
	profitLoss: number;
	rankBasis: "returnPercentage";
}

export interface NepseApiResponse<T> {
	success: boolean;
	source: NepseSourceStatus;
	data: T;
	lastUpdated: string;
	error?: string;
}

const getNepse = <T,>(path: string): Promise<NepseApiResponse<T>> =>
	api.get(path).then((res) => res.data);

const getStocks = (): Promise<{ stocks: NepseStock[]; status: MarketStatus }> =>
	Promise.all([
		getNepse<NepseStock[]>("/nepse/live"),
		api.get("/market/status").then((res) => res.data),
	]).then(([live, status]) => ({
		stocks: live.data.map((stock) => ({
			...stock,
			sourceStatus: live.source,
		})),
		status: {
			...status,
			sourceStatus: live.source,
		},
	}));

const getStock = (symbol: string): Promise<NepseStock> =>
	api.get(`/market/stocks/${symbol}`).then((res) => res.data);

const getHistory = (symbol: string, period: string): Promise<number[][]> =>
	api.get(`/market/history/${symbol}?period=${period}`).then((res) => res.data);

const getMarketStatus = (): Promise<MarketStatus> =>
	api.get("/market/status").then((res) => res.data);

const getInsight = (symbol: string): Promise<Insight> =>
	api.get(`/market/insights/${symbol}`).then((res) => res.data);

const getNews = (symbol = ""): Promise<NewsItem[]> =>
	api.get("/news/" + symbol).then((res) => res.data);

const getLeaderboard = (): Promise<LeaderboardUser[]> =>
	api.get("/leaderboard").then((res) => res.data.users);

const getCompetitions = (): Promise<Competition[]> =>
	api.get("/competitions").then((res) => res.data.competitions);

const getSummary = () => getNepse<any>("/nepse/summary");
const getTopGainers = () => getNepse<NepseStock[]>("/nepse/top-gainers");
const getTopLosers = () => getNepse<NepseStock[]>("/nepse/top-losers");
const getCompanies = () => getNepse<any[]>("/nepse/companies");
const getIndex = () => getNepse<any[]>("/nepse/index");
const validateStock = (symbol: string) => getNepse<any>(`/nepse/validate/${symbol}`);
const getSuggestions = (symbol: string) =>
	getNepse<any[]>(`/nepse/suggestions/${symbol}`);

export default {
	getStocks,
	getStock,
	getHistory,
	getMarketStatus,
	getInsight,
	getNews,
	getLeaderboard,
	getCompetitions,
	getSummary,
	getTopGainers,
	getTopLosers,
	getCompanies,
	getIndex,
	validateStock,
	getSuggestions,
};
