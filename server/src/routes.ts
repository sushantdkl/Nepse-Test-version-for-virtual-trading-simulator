import express from "express";
const router = express.Router();
import { verifySignUp, authJwt } from "./middleware";
import authController from "./controller/auth.controller";
import userController from "./controller/user.controller";
import stocksController from "./controller/stocks.controller";
import newsController from "./controller/news.controller";
import leaderboardController from "./controller/leaderboard.controller";
import competitionController from "./controller/competition.controller";
import nepseController from "./controller/nepse.controller";

// Auth routes
router.post(
	"/api/auth/signup",
	[verifySignUp.checkDuplicateUsername],
	authController.signup,
);
router.post("/api/auth/login", authController.login);

// User data routes
router.get("/api/user/ledger", [authJwt.verifyToken], userController.getLedger);
router.get(
	"/api/user/holdings",
	[authJwt.verifyToken],
	userController.getHoldings,
);
router.get(
	"/api/user/portfolio",
	[authJwt.verifyToken],
	userController.getPortfolio,
);
router.get("/api/user/leaderboard", leaderboardController.getLeaderboard);
router.get("/api/portfolio", [authJwt.verifyToken], userController.getPortfolio);
router.get("/api/leaderboard", leaderboardController.getLeaderboard);

// User watchlist routes
router.get(
	"/api/user/watchlist",
	[authJwt.verifyToken],
	userController.getWatchlist,
);
router.post(
	"/api/user/watchlist/add/:symbol",
	[authJwt.verifyToken],
	userController.addToWatchlist,
);
router.post(
	"/api/user/watchlist/remove/:symbol",
	[authJwt.verifyToken],
	userController.removeFromWatchlist,
);

// Stocks routes
router.get("/api/nepse/health", nepseController.health);
router.get("/api/nepse/summary", nepseController.summary);
router.get("/api/nepse/live", nepseController.live);
router.get("/api/nepse/price-volume", nepseController.priceVolume);
router.get("/api/nepse/top-gainers", nepseController.topGainers);
router.get("/api/nepse/top-losers", nepseController.topLosers);
router.get("/api/nepse/companies", nepseController.companies);
router.get("/api/nepse/index", nepseController.index);
router.get("/api/nepse/validate/:symbol", nepseController.validate);
router.get("/api/nepse/suggestions/:symbol", nepseController.suggestions);

router.get("/api/market/status", stocksController.getStatus);
router.get("/api/market/stocks", stocksController.getMarketStocks);
router.get("/api/market/stocks/:symbol", stocksController.getInfo);
router.get("/api/market/history/:symbol", stocksController.getHistorical);
router.get("/api/market/insights/:symbol", stocksController.getPrediction);
router.get("/api/stocks/search/:query", stocksController.search);
router.get("/api/stocks/:symbol/info", stocksController.getInfo);
router.get("/api/stocks/:symbol/historical", stocksController.getHistorical);

router.post(
	"/api/trades/buy",
	[authJwt.verifyToken],
	stocksController.buyStock,
);

router.post(
	"/api/trades/sell",
	[authJwt.verifyToken],
	stocksController.sellStock,
);

router.post(
	"/api/stocks/:symbol/buy",
	[authJwt.verifyToken],
	stocksController.buyStock,
);

router.post(
	"/api/stocks/:symbol/sell",
	[authJwt.verifyToken],
	stocksController.sellStock,
);

// News routes
router.get("/api/news", newsController.getNews);
router.get("/api/news/:symbol", newsController.getNews);

// Competition routes
router.get("/api/competitions", competitionController.getCompetitions);

module.exports = router;
