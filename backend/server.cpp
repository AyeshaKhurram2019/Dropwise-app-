// Dropwise web server: exposes the same calculations as dropwise.cpp over HTTP.
// Needs httplib.h (single header) in the same folder.
//
// Build:  g++ -std=c++17 server.cpp -o server -pthread          (Linux / Mac)
//         g++ -std=c++17 server.cpp -o server -lws2_32 -lwsock32 (Windows MinGW)
// Run from the backend folder:  ./server   then open http://localhost:8080

#include "httplib.h"
#include <cmath>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>

using namespace std;

// ---------- Same constants as dropwise.cpp ----------
const double FIRST_FLUSH_LOSS = 0.10;
const double SQFT_TO_M2 = 0.092903;
const double MARLA_TO_M2 = 25.2929;
const double ROOF_COEFF[3] = {0.85, 0.80, 0.90};
const double CITY_RAIN[5][12] = {
    {60, 70, 80, 55, 35,  70, 300, 320, 120, 25, 15, 30},
    {25, 30, 35, 20, 20,  55, 200, 190,  80, 10,  5, 10},
    { 6,  9,  8,  3,  1,   8,  85,  50,  15,  2,  1,  4},
    {35, 45, 60, 40, 20,  25, 120, 110,  45, 15, 10, 20},
    {50, 45, 40, 15,  5,   2,  12,  10,   2,  3,  8, 25}
};

// ---------- Same formulas as dropwise.cpp ----------
double litresCollected(double areaM2, double rainfallMm, int roofIndex) {
    return areaM2 * rainfallMm * ROOF_COEFF[roofIndex] * (1.0 - FIRST_FLUSH_LOSS);
}

double savingsPKR(double litres, double pricePer1000L) {
    return (litres / 1000.0) * pricePer1000L;
}

// ---------- Helpers ----------
// Reads a query parameter; returns false if missing or outside [lo, hi]
// (same ranges as readInt / readDouble in dropwise.cpp).
bool getNum(const httplib::Request &req, const char *key, double lo, double hi,
            bool whole, double &out) {
    if (!req.has_param(key)) return false;
    try {
        size_t used = 0;
        string text = req.get_param_value(key);
        double v = stod(text, &used);
        if (used != text.size() || v < lo || v > hi) return false;
        if (whole && v != floor(v)) return false;
        out = v;
        return true;
    } catch (...) {
        return false;
    }
}

string num(double v) {
    ostringstream o;
    o << setprecision(12) << v;
    return o.str();
}

string maybe(bool ok, double v) { return ok ? num(v) : "null"; }

string array12(const double *a) {
    string s = "[";
    for (int i = 0; i < 12; i++) s += (i ? "," : "") + num(a[i]);
    return s + "]";
}

int main() {
    httplib::Server svr;

    // Allow the page to call the API even when opened from a file or Live Server
    svr.set_default_headers({{"Access-Control-Allow-Origin", "*"}});

    // Also serve the frontend folder, so http://localhost:8080 shows the app
    if (!svr.set_mount_point("/", "../frontend")) {
        cout << "Note: ../frontend not found. Run the server from the backend folder.\n";
    }

    svr.Get("/api/health", [](const httplib::Request &, httplib::Response &res) {
        res.set_content("{\"status\":\"ok\"}", "application/json");
    });

    // GET /api/calc?area=10&unit=marla&roof=0&rain=300&people=4&lpd=135&days=30&price=1500&city=0&cost=150000
    // Anything missing or out of range comes back as null.
    svr.Get("/api/calc", [](const httplib::Request &req, httplib::Response &res) {
        double area, rain, people, lpd, days, price, roofD, cityD, cost;
        bool hasArea = getNum(req, "area", 0.1, 100000, false, area);
        bool hasRain = getNum(req, "rain", 0.1, 5000, false, rain);
        bool hasPeople = getNum(req, "people", 1, 100, true, people);
        bool hasLpd = getNum(req, "lpd", 10, 1000, false, lpd);
        bool hasDays = getNum(req, "days", 1, 365, true, days);
        bool hasPrice = getNum(req, "price", 1, 100000, false, price);
        bool hasCost = getNum(req, "cost", 1000, 10000000, false, cost);
        int roof = getNum(req, "roof", 0, 2, true, roofD) ? (int)roofD : 0;
        int city = getNum(req, "city", 0, 4, true, cityD) ? (int)cityD : 0;

        string unit = req.has_param("unit") ? req.get_param_value("unit") : "m2";
        double areaM2 = 0;
        if (hasArea) {
            if (unit == "marla") areaM2 = area * MARLA_TO_M2;
            else if (unit == "sqft") areaM2 = area * SQFT_TO_M2;
            else areaM2 = area;
        }

        // Collected water and scenarios (Low 50%, Normal 100%, Heavy 150%)
        bool hasLitres = hasArea && hasRain;
        double litres = hasLitres ? litresCollected(areaM2, rain, roof) : 0;
        double scen[3] = {0, 0, 0};
        double factors[3] = {0.5, 1.0, 1.5};
        if (hasLitres)
            for (int i = 0; i < 3; i++) scen[i] = litresCollected(areaM2, rain * factors[i], roof);

        // Tank sizing: rounded up to the next 500 litres
        bool hasDemand = hasPeople && hasLpd && hasDays;
        double demand = hasDemand ? people * lpd * days : 0;
        double tank = hasDemand ? ceil(demand / 500.0) * 500.0 : 0;
        bool hasCover = hasDemand && hasLitres;
        double coverage = hasCover ? min(100.0, litres / demand * 100.0) : 0;

        // Savings, 30-day demand and payback
        bool hasSaved = hasLitres && hasPrice;
        double saved = hasSaved ? savingsPKR(litres, price) : 0;
        bool hasMonthPct = hasLitres && hasPeople && hasLpd;
        double monthPct = hasMonthPct ? litres / (people * lpd * 30.0) * 100.0 : 0;
        bool hasPayback = hasSaved && hasCost && saved > 0;
        double payback = hasPayback ? cost / saved : 0;

        // City report
        double monthly[12], monthlySaved[12];
        for (int m = 0; m < 12; m++) {
            monthly[m] = hasArea ? litresCollected(areaM2, CITY_RAIN[city][m], roof) : 0;
            monthlySaved[m] = (hasArea && hasPrice) ? savingsPKR(monthly[m], price) : 0;
        }

        string j = "{";
        j += "\"areaM2\":" + maybe(hasArea, areaM2);
        j += ",\"litres\":" + maybe(hasLitres, litres);
        j += ",\"scenarios\":" + string(hasLitres ? "[" + num(scen[0]) + "," + num(scen[1]) + "," + num(scen[2]) + "]" : "null");
        j += ",\"demand\":" + maybe(hasDemand, demand);
        j += ",\"tank\":" + maybe(hasDemand, tank);
        j += ",\"coverage\":" + maybe(hasCover, coverage);
        j += ",\"saved\":" + maybe(hasSaved, saved);
        j += ",\"monthPct\":" + maybe(hasMonthPct, monthPct);
        j += ",\"payback\":" + maybe(hasPayback, payback);
        j += ",\"monthly\":" + string(hasArea ? array12(monthly) : "null");
        j += ",\"monthlySaved\":" + string((hasArea && hasPrice) ? array12(monthlySaved) : "null");
        j += "}";
        res.set_content(j, "application/json");
    });

    cout << "Dropwise server running at http://localhost:8080\n";
    cout << "Press Ctrl+C to stop.\n";
    svr.listen("127.0.0.1", 8080);
    return 0;
}
