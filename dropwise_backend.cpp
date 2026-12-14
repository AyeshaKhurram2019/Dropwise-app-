#include <iostream>
#include <string>
#include <cmath>
#include <iomanip>

using namespace std;

const double FIRST_FLUSH_LOSS = 0.10;
const double SQFT_TO_M2 = 0.092903;
const double MARLA_TO_M2 = 25.2929;

const int NUM_ROOFS = 3;
const string ROOF_NAMES[NUM_ROOFS] = {
    "Concrete (RCC)",
    "Clay / concrete tiles",
    "Metal sheet"
};
const double ROOF_COEFF[NUM_ROOFS] = {0.85, 0.80, 0.90};

const int NUM_CITIES = 5;
const string CITY_NAMES[NUM_CITIES] = {
    "Islamabad",
    "Lahore",
    "Karachi",
    "Peshawar",
    "Quetta"
};
const double CITY_RAIN[NUM_CITIES][12] = {
    {60, 70, 80, 55, 35,  70, 300, 320, 120, 25, 15, 30},
    {25, 30, 35, 20, 20,  55, 200, 190,  80, 10,  5, 10},
    { 6,  9,  8,  3,  1,   8,  85,  50,  15,  2,  1,  4},
    {35, 45, 60, 40, 20,  25, 120, 110,  45, 15, 10, 20},
    {50, 45, 40, 15,  5,   2,  12,  10,   2,  3,  8, 25}
};

const string MONTHS[12] = {
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
};

struct Household {
    double areaM2;
    int roofIndex;
    double rainfallMm;
    int people;
    double litresPerPersonPerDay;
    int dryDays;
    double tankerPrice;
    int hasSavedSummary;
    double lastLitres;
    double lastSaved;
};

int readInt(string prompt, int lo, int hi) {
    int value;
    while (true) {
        cout << prompt;
        if (cin >> value && value >= lo && value <= hi) {
            return value;
        }
        cout << "  Invalid input! Enter a whole number from " << lo << " to " << hi << ".\n";
        cin.clear();
        cin.ignore(1000, '\n');
    }
}

double readDouble(string prompt, double lo, double hi) {
    double value;
    while (true) {
        cout << prompt;
        if (cin >> value && value >= lo && value <= hi) {
            return value;
        }
        cout << "  Invalid input! Enter a number from " << lo << " to " << hi << ".\n";
        cin.clear();
        cin.ignore(1000, '\n');
    }
}

double litresCollected(double areaM2, double rainfallMm, int roofIndex) {
    return areaM2 * rainfallMm * ROOF_COEFF[roofIndex] * (1.0 - FIRST_FLUSH_LOSS);
}

double savingsPKR(double litres, double pricePer1000L) {
    return (litres / 1000.0) * pricePer1000L;
}

void printBar(double value, double maxValue, int maxHashes) {
    int i;
    int count;
    if (maxValue <= 0) {
        return;
    }
    count = (int)round((value / maxValue) * maxHashes);
    if (count < 0) {
        count = 0;
    }
    for (i = 0; i < count; i++) {
        cout << '#';
    }
}

void showBanner() {
    cout << "\n=============================================\n";
    cout << "   DROPWISE - Rainwater Collection Calculator\n";
    cout << "=============================================\n";
}

void showSetup(Household h) {
    cout << "\n--- Current setup ---\n";
    if (h.areaM2 > 0) {
        cout << "Roof area : " << fixed << setprecision(1) << h.areaM2
             << " m2 (" << ROOF_NAMES[h.roofIndex] << ")\n";
    } else {
        cout << "Roof area : not set\n";
    }

    if (h.rainfallMm > 0) {
        cout << "Rainfall  : " << fixed << setprecision(1) << h.rainfallMm << " mm\n";
    } else {
        cout << "Rainfall  : not set\n";
    }
}

int hasRoof(Household h) {
    if (h.areaM2 <= 0) {
        cout << "\nPlease enter your roof area and type first (Option 1).\n";
        return 0;
    }
    return 1;
}

int hasRainfall(Household &h) {
    if (!hasRoof(h)) {
        return 0;
    }
    if (h.rainfallMm <= 0) {
        h.rainfallMm = readDouble("Enter rainfall in mm for the period: ", 0.1, 5000);
    }
    return 1;
}

void setRoof(Household &h) {
    int unit;
    double area;
    int i;

    cout << "\nRoof area unit:\n";
    cout << "  1. Square metres (m^2)\n";
    cout << "  2. Square feet (sq.ft)\n";
    cout << "  3. Marla\n";
    unit = readInt("Choose (1-3): ", 1, 3);

    area = readDouble("Enter roof area: ", 0.1, 100000);
    if (unit == 1) {
        h.areaM2 = area;
    } else if (unit == 2) {
        h.areaM2 = area * SQFT_TO_M2;
    } else {
        h.areaM2 = area * MARLA_TO_M2;
    }

    cout << "\nRoof type:\n";
    for (i = 0; i < NUM_ROOFS; i++) {
        cout << "  " << (i + 1) << ". " << ROOF_NAMES[i]
             << " (" << (int)(ROOF_COEFF[i] * 100) << "% runoff)\n";
    }
    h.roofIndex = readInt("Choose (1-3): ", 1, NUM_ROOFS) - 1;

    cout << "Saved: " << fixed << setprecision(1) << h.areaM2
         << " m2, " << ROOF_NAMES[h.roofIndex] << ".\n";
}

void setRainfall(Household &h) {
    h.rainfallMm = readDouble("\nEnter rainfall in mm (month, season, or storm): ", 0.1, 5000);
    cout << "Rainfall saved: " << fixed << setprecision(1) << h.rainfallMm << " mm.\n";
}

void quickCalc(Household &h) {
    double litres;
    if (!hasRainfall(h)) {
        return;
    }

    litres = litresCollected(h.areaM2, h.rainfallMm, h.roofIndex);
    cout << "\n--- Estimated collected water ---\n";
    cout << "Roof area      : " << fixed << setprecision(1) << h.areaM2 << " m2\n";
    cout << "Rainfall       : " << fixed << setprecision(1) << h.rainfallMm << " mm\n";
    cout << "Runoff coeff.  : " << fixed << setprecision(2) << ROOF_COEFF[h.roofIndex]
         << " (after " << (int)(FIRST_FLUSH_LOSS * 100) << "% first-flush loss)\n";
    cout << "Collected water: " << fixed << setprecision(0) << litres
         << " litres (" << fixed << setprecision(2) << (litres / 1000.0) << " m3)\n";
}

void compareScenarios(Household &h) {
    string labels[3] = {
        "Low rainfall   (50%) ",
        "Normal rainfall(100%)",
        "Heavy rainfall (150%)"
    };
    double factors[3] = {0.5, 1.0, 1.5};
    double litres[3];
    int i;

    if (!hasRainfall(h)) {
        return;
    }

    for (i = 0; i < 3; i++) {
        litres[i] = litresCollected(h.areaM2, h.rainfallMm * factors[i], h.roofIndex);
    }

    cout << "\n--- Scenario comparison (base rainfall " << fixed << setprecision(0)
         << h.rainfallMm << " mm) ---\n";
    for (i = 0; i < 3; i++) {
        cout << labels[i] << " : " << setw(9) << fixed << setprecision(0) << litres[i] << " L  ";
        printBar(litres[i], litres[2], 25);
        cout << "\n";
    }
}

void storageEstimate(Household &h) {
    double demand;
    double tankSize;
    double collected;
    double pct;

    cout << "\n--- Storage tank estimate ---\n";
    h.people = readInt("Number of people in household: ", 1, 100);
    h.litresPerPersonPerDay = readDouble("Daily water use per person in litres (e.g. 135): ", 10, 1000);
    h.dryDays = readInt("Dry days tank should cover without rain: ", 1, 365);

    demand = h.people * h.litresPerPersonPerDay * h.dryDays;
    tankSize = ceil(demand / 500.0) * 500.0;

    cout << "\nWater needed for " << h.dryDays << " days : "
         << fixed << setprecision(0) << demand << " litres\n";
    cout << "Recommended tank size       : "
         << fixed << setprecision(0) << tankSize << " litres\n";

    if (h.areaM2 > 0 && h.rainfallMm > 0) {
        collected = litresCollected(h.areaM2, h.rainfallMm, h.roofIndex);
        cout << "Collected at " << fixed << setprecision(0) << h.rainfallMm
             << " mm rain    : " << collected << " litres\n";
        if (collected >= demand) {
            cout << "Result: Roof collection covers the full dry-day demand.\n";
        } else {
            pct = (collected / demand) * 100.0;
            cout << "Result: Roof collection covers " << fixed << setprecision(0)
                 << pct << "% of demand.\n";
        }
    } else {
        cout << "(Tip: Set roof area and rainfall to compare collection with demand.)\n";
    }
}

void savingsAndRoi(Household &h) {
    double litres;
    double saved;
    double monthlyDemand;
    double pct;
    int checkRoi;
    double setupCost;
    double periods;

    if (!hasRainfall(h)) {
        return;
    }

    h.tankerPrice = readDouble("Water tanker price in PKR per 1000 litres (e.g. 1500): ", 1, 100000);
    litres = litresCollected(h.areaM2, h.rainfallMm, h.roofIndex);
    saved = savingsPKR(litres, h.tankerPrice);
    monthlyDemand = h.people * h.litresPerPersonPerDay * 30.0;

    cout << "\n--- Potential savings ---\n";
    cout << "Water collected : " << fixed << setprecision(0) << litres << " litres\n";
    cout << "Money saved     : PKR " << fixed << setprecision(0) << saved << "\n";
    if (monthlyDemand > 0) {
        pct = (litres / monthlyDemand) * 100.0;
        cout << "Covers about    : " << fixed << setprecision(0)
             << pct << "% of 30-day demand for " << h.people << " people\n";
    }

    checkRoi = readInt("\nCheck installation payback period? (1 = Yes, 0 = No): ", 0, 1);
    if (checkRoi == 1 && saved > 0) {
        setupCost = readDouble("Enter estimated installation cost in PKR: ", 1000, 10000000);
        periods = setupCost / saved;
        cout << "Estimated payback: " << fixed << setprecision(1) << periods
             << " similar rainfall periods to recover setup cost.\n";
    }
}

void cityReport(Household &h) {
    int c;
    double monthlyL[12];
    double maxL;
    int m;
    double totalL;
    double totalS;
    double s;

    if (!hasRoof(h)) {
        return;
    }

    cout << "\nSelect city:\n";
    for (c = 0; c < NUM_CITIES; c++) {
        cout << "  " << (c + 1) << ". " << CITY_NAMES[c] << "\n";
    }
    c = readInt("Choose (1-5): ", 1, NUM_CITIES) - 1;
    h.tankerPrice = readDouble("Water tanker price in PKR per 1000 litres (e.g. 1500): ", 1, 100000);

    maxL = 0;
    for (m = 0; m < 12; m++) {
        monthlyL[m] = litresCollected(h.areaM2, CITY_RAIN[c][m], h.roofIndex);
        if (monthlyL[m] > maxL) {
            maxL = monthlyL[m];
        }
    }

    totalL = 0;
    totalS = 0;
    cout << "\n--- Yearly collection for " << CITY_NAMES[c] << " ---\n";
    cout << "Month   Rain(mm)   Litres      Saved(PKR)   Chart\n";
    for (m = 0; m < 12; m++) {
        s = savingsPKR(monthlyL[m], h.tankerPrice);
        totalL = totalL + monthlyL[m];
        totalS = totalS + s;
        cout << left << setw(8) << MONTHS[m]
             << right << setw(8) << fixed << setprecision(0) << CITY_RAIN[c][m]
             << setw(11) << fixed << setprecision(0) << monthlyL[m]
             << setw(13) << fixed << setprecision(0) << s << "   ";
        printBar(monthlyL[m], maxL, 15);
        cout << "\n";
    }
    cout << "--------------------------------------------------------\n";
    cout << "Total   " << setw(19) << fixed << setprecision(0) << totalL
         << setw(13) << fixed << setprecision(0) << totalS << "\n";
}

void siteChecklist() {
    string questions[5] = {
        "Roof is free from toxic/rusty paint? (1=Yes, 0=No): ",
        "Gutters and downpipes are properly connected? (1=Yes, 0=No): ",
        "First-flush drain cap is installed? (1=Yes, 0=No): ",
        "Storage tank has a tight, opaque lid? (1=Yes, 0=No): ",
        "Overflow pipe leads safely to drain/garden? (1=Yes, 0=No): "
    };
    int i;
    int score;

    cout << "\n--- 4-Stage Filtration & Site Readiness Check ---\n";
    cout << "1. Gutter Mesh        : Blocks leaves and debris\n";
    cout << "2. First-Flush Pipe   : Diverts initial dirty roof water\n";
    cout << "3. Sand/Gravel Filter : Cleans fine silt before storage\n";
    cout << "4. Covered Tank       : Prevents algae and mosquitoes\n\n";

    score = 0;
    for (i = 0; i < 5; i++) {
        score = score + readInt(questions[i], 0, 1);
    }

    cout << "\nReadiness Score: " << score << " / 5 (" << (score * 20) << "%)\n";
}

void recordSummary(Household &h) {
    if (!hasRainfall(h)) {
        return;
    }

    h.lastLitres = litresCollected(h.areaM2, h.rainfallMm, h.roofIndex);
    h.lastSaved = savingsPKR(h.lastLitres, h.tankerPrice);
    h.hasSavedSummary = 1;

    cout << "\n--- Summary recorded in memory ---\n";
    cout << "Roof area : " << fixed << setprecision(1) << h.areaM2
         << " m2 (" << ROOF_NAMES[h.roofIndex] << ")\n";
    cout << "Rainfall  : " << fixed << setprecision(1) << h.rainfallMm << " mm\n";
    cout << "Collected : " << fixed << setprecision(0) << h.lastLitres << " litres\n";
    cout << "Saved     : PKR " << fixed << setprecision(0) << h.lastSaved
         << " (at PKR " << fixed << setprecision(0) << h.tankerPrice << " / 1000L)\n";
}

void showRecordedSummary(Household h) {
    if (h.hasSavedSummary == 0) {
        cout << "\nNo recorded summary yet. Use Option 9 first.\n";
        return;
    }

    cout << "\n=== Recorded Summary ===\n";
    cout << "Roof area : " << fixed << setprecision(1) << h.areaM2
         << " m2 (" << ROOF_NAMES[h.roofIndex] << ")\n";
    cout << "Rainfall  : " << fixed << setprecision(1) << h.rainfallMm << " mm\n";
    cout << "Collected : " << fixed << setprecision(0) << h.lastLitres << " litres\n";
    cout << "Saved     : PKR " << fixed << setprecision(0) << h.lastSaved
         << " (at PKR " << fixed << setprecision(0) << h.tankerPrice << " / 1000L)\n";
}

int main() {
    Household h;
    int choice;

    h.areaM2 = 0;
    h.roofIndex = 0;
    h.rainfallMm = 0;
    h.people = 4;
    h.litresPerPersonPerDay = 135;
    h.dryDays = 30;
    h.tankerPrice = 1500;
    h.hasSavedSummary = 0;
    h.lastLitres = 0;
    h.lastSaved = 0;

    showBanner();

    do {
        showSetup(h);
        cout << "\nMENU\n";
        cout << "  1. Enter roof area and type\n";
        cout << "  2. Enter rainfall\n";
        cout << "  3. Calculate collected water\n";
        cout << "  4. Compare rainfall scenarios\n";
        cout << "  5. Estimate storage tank size\n";
        cout << "  6. Show potential savings & payback\n";
        cout << "  7. Yearly report for a city\n";
        cout << "  8. Site readiness & filtration check\n";
        cout << "  9. Record summary\n";
        cout << " 10. View recorded summary\n";
        cout << "  0. Exit\n";

        choice = readInt("Choose (0-10): ", 0, 10);

        switch (choice) {
            case 1:  setRoof(h);              break;
            case 2:  setRainfall(h);          break;
            case 3:  quickCalc(h);            break;
            case 4:  compareScenarios(h);     break;
            case 5:  storageEstimate(h);      break;
            case 6:  savingsAndRoi(h);        break;
            case 7:  cityReport(h);           break;
            case 8:  siteChecklist();         break;
            case 9:  recordSummary(h);        break;
            case 10: showRecordedSummary(h);  break;
            case 0:  cout << "\nSave water, save money. Goodbye!\n"; break;
        }
    } while (choice != 0);

    return 0;
}
