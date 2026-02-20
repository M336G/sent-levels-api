import { checkDataUpdate } from "./functions.js";

const SENT_DATA = { levels: [], lastCheck: 0 };

export default {
	async fetch(request) {
		try {
			const url = new URL(request.url);

			// GET /
			// Redirects to the GET /levels/ endpoint
			if (request.method === "GET" && url.pathname === "/") {
				return Response.redirect("https://sent-levels-api.m336.workers.dev/levels/");

			// GET /level/<id>
			// Check if a level ID is in the latest sends
			} else if (request.method === "GET" && url.pathname.startsWith("/level/")) {
				// If it's the first time fetching the levels await it otherwise
				// do it in parallel of the request to not increase the load time
				if (SENT_DATA.levels.length === 0)
					await checkDataUpdate(SENT_DATA);
				else
					checkDataUpdate(SENT_DATA);

				// If even after the check there are no levels, throw directly
				if (SENT_DATA.levels.length === 0)
					return new Response(JSON.stringify({
						error: "Failed getting the latest sent levels; please try again later"
					}), {
						headers: { "Content-Type": "application/json" },
						status: 500
					});

				const levelId = Number(url.pathname.split("/").pop());

				// Make sure it's a valid positive ID (and also that it's supplied)
				if (!Number.isInteger(levelId) || levelId <= 0)
					return new Response(JSON.stringify({
						error: "Please supply a (valid and positive) level ID after the last /"
					}), {
						headers: { "Content-Type": "application/json" },
						status: 400
					});

				return new Response(JSON.stringify({
					sent: SENT_DATA.levels.includes(levelId)
				}));

			// GET /levels or GET /levels/
			// Get a list of the latest sent levels
			} else if (request.method === "GET" && (url.pathname === "/levels" || url.pathname === "/levels/")) {
				// If it's the first time fetching the levels await it otherwise
				// do it in parallel of the request to not increase the load time
				if (SENT_DATA.levels.length === 0)
					await checkDataUpdate(SENT_DATA);
				else
					checkDataUpdate(SENT_DATA);

				// If even after the check there are no levels, throw directly
				if (SENT_DATA.levels.length === 0)
					return new Response(JSON.stringify({
						error: "Failed getting the latest sent levels; please try again later"
					}), {
						headers: { "Content-Type": "application/json" },
						status: 500
					});

				return new Response(JSON.stringify(SENT_DATA), {
					headers: { "Content-Type": "application/json" }
				});

			// If none of the existing endpoints are matched
			} else {
				return new Response(JSON.stringify({
					"error": "Not Found"
				}), {
					headers: { "Content-Type": "application/json" },
					status: 404
				});
			}
		} catch (error) {
			console.error("Something went wrong:", error.stack || error);
			return new Response(JSON.stringify({
				"error": "Internal Server Error"
			}), {
				headers: { "Content-Type": "application/json" },
				status: 500
			});
		}
	}
};