import mongoose from "mongoose";
mongoose.Promise = global.Promise;

require("dotenv").config();

const uri =
	process.env.MONGO_URI ||
	(process.env.MONGODB_USERNAME &&
	process.env.MONGODB_PASSWORD &&
	process.env.MONGODB_CLUSTER
		? "mongodb+srv://" +
			process.env.MONGODB_USERNAME +
			":" +
			process.env.MONGODB_PASSWORD +
			"@" +
			process.env.MONGODB_CLUSTER +
			"/users?authMechanism=DEFAULT&retryWrites=true&w=majority"
		: "");

if (uri) {
	mongoose.connect(uri);
} else {
	console.warn("MONGO_URI is not configured. Auth, portfolio, and trading routes need MongoDB.");
}

const db = mongoose.connection;

db.on("error", console.error.bind(console, "connection error:"));

db.once("open", () => {
	console.log("Connected to Database");
});

module.exports = db;
