# 💧 Dropwise — Smart Rainwater Harvesting & Urban Water Planning System (PF Lab Project)

![Course](https://img.shields.io/badge/Course-Programming_Fundamentals_(PF)-0078D7?style=for-the-badge)
![Project](https://img.shields.io/badge/Project-Dropwise_App-2EA44F?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Completed-brightgreen?style=for-the-badge)

**Dropwise** is an end-to-end **Programming Fundamentals (PF) Lab Project** developed to calculate rooftop rainwater harvesting potential, compare regional precipitation profiles across major Pakistani cities, estimate financial water savings, and determine optimal household storage tank capacities.

---

## 📌 Table of Contents
1. [Problem Statement & Background](#problem-statement--background)
2. [Project Objectives](#project-objectives)
3. [Detailed Features & Modules](#detailed-features--modules)
4. [Engineering Formulas & Mathematical Logic](#engineering-formulas--mathematical-logic)
5. [Programming Fundamentals Concepts Applied](#programming-fundamentals-concepts-applied)
6. [System Architecture & Folder Structure](#system-architecture--folder-structure)
7. [Sample Test Cases & Output](#sample-test-cases--output)
8. [Installation & How to Run](#installation--how-to-run)
9. [Future Enhancements](#future-enhancements)

---

## 🌍 Problem Statement & Background

Rapid urbanization and population growth across cities in Pakistan have placed severe pressure on municipal water supplies and underground aquifers. At the same time, millions of liters of clean rainwater run off residential rooftops into storm drains during monsoon and winter rain spells.

Most homeowners lack a simple, practical way to answer basic planning questions:
* *How much water can my roof actually collect in a year?*
* *How much money can I save on commercial water tankers?*
* *What size storage tank does my family need for dry spells?*

**Dropwise** addresses this gap by combining local meteorological rainfall data with civil engineering runoff formulas into a clean, interactive application.

---

## 🎯 Project Objectives

* Build a modular, logic-driven application applying core **Programming Fundamentals** concepts.
* Accurately convert local land/roof measurement units (**Marla**, **Square Feet**, **Square Meters**) into standardized metric areas.
* Model realistic rainwater collection using roof surface runoff coefficients and first-flush diversion losses.
* Provide multi-city climate comparisons and financial payback projections to encourage sustainable water conservation.

---

## ✨ Detailed Features & Modules

## 1. Rooftop Rainwater Yield Calculator
* **Flexible Area Inputs:** Supports **Marla**, **Square Feet (Sq.Ft)**, and **Square Meters (m²)** with automatic unit conversion.
* **Roof Material Efficiency:** Models four common residential roof types:
  * **Galvanized Metal Sheet:** `90%` (`0.90` runoff coefficient)
  * **Concrete / RCC Slab:** `85%` (`0.85` runoff coefficient)
  * **Clay / Ceramic Tiles:** `80%` (`0.80` runoff coefficient)
  * **Asphalt Shingles:** `75%` (`0.75` runoff coefficient)
* **First-Flush Loss Adjustment:** Allows users to configure initial roof-wash diversion loss (`5%` to `20%`) so dust and debris are excluded from clean yield estimates.
* **Monthly & Annual Breakdown:** Computes month-by-month water collection (in Liters and Cubic Meters) and identifies the peak harvesting month.

## 2. Regional City Rainfall Explorer
* Stores 12-month historical precipitation profiles for **five major cities**:
  * **Islamabad** (`1,280 mm/year` — Strong summer monsoon & winter rains)
  * **Lahore** (`740 mm/year` — Subtropical monsoon concentration)
  * **Peshawar** (`525 mm/year` — Bi-modal spring & monsoon pattern)
  * **Quetta** (`217 mm/year` — Winter precipitation profile)
  * **Karachi** (`192 mm/year` — Short, high-intensity monsoon bursts)
* Enables side-by-side comparison of annual rainfall and standard 10-Marla roof harvesting yields across cities.

## 3. Financial Savings & Tanker Replacement Estimator
* Converts total annual harvested liters into equivalent **1,000-Liter commercial water tankers** saved.
* Calculates annual financial savings in **PKR** based on user-entered local tanker rates.

## 4. Storage Tank Sizer & 5-Year ROI Simulator
* **Demand-Based Tank Sizing:** Computes recommended tank capacity (rounded to standard 500L increments) using:
  * Number of household members
  * Daily water consumption per person (default: `135 Liters/day`)
  * Target dry-spell reserve days
* **5-Year Financial Projection:** Compares installation setup cost against cumulative annual water savings to calculate the exact **payback period (in years)** and 5-year net profit.

## 5. System Installation & Filtration Blueprint
* Guides users through the **4 stages of residential rainwater harvesting**:
  1. Catchment & Gutter Leaf Screen
  2. First-Flush Diverter Standpipe
  3. Sand, Gravel & Activated Charcoal Filter Chamber
  4. Covered Storage Cistern & Groundwater Recharge Overflow

---

## 🔬 Engineering Formulas & Mathematical Logic

## Core Rainwater Yield Formula
$$\text{Yield (Liters)} = \text{Roof Area (m}^2\text{)} \times \text{Rainfall (mm)} \times C_{\text{runoff}} \times \left(1 - \frac{\text{First-Flush \%}}{100}\right)$$

## Standard Unit Conversion Constants
* `1 Marla` = `25.2929 m²`
* `1 Square Foot (Sq.Ft)` = `0.092903 m²`
* `1 mm rainfall on 1 m²` = `1 Liter` of water
* `1 Cubic Meter (m³)` = `1,000 Liters`

## Storage Tank Capacity Formula
$$\text{Required Reserve (Liters)} = \text{Family Members} \times \text{Daily Usage per Person (L)} \times \text{Dry Reserve Days}$$

## Payback Period Formula
$$\text{Payback Period (Years)} = \frac{\text{Initial Installation Cost (PKR)}}{\text{Annual Tanker Savings (PKR)}}$$

---

## 🧠 Programming Fundamentals Concepts Applied

* **Functions & Modular Decomposition:** Isolated unit conversions, yield computations, city lookups, tank sizing, and financial projections into dedicated, reusable functions.
* **Arrays / Lists & Structured Datasets:** Organized 12-month city rainfall series, roof efficiency mappings, and multi-year ROI schedules cleanly.
* **Loops & Iteration:** Processed monthly precipitation totals, peak-month detection, city benchmark tables, and 5-year cumulative savings projections.
* **Conditional Statements & Input Validation:** Handled unit selection branches, safe numeric bounds, and zero-division guards in payback calculations.
* **Frontend & Backend Integration:** Connected interactive user inputs with backend processing logic for live, responsive results.

---

## 📂 System Architecture & Folder Structure

```text
dropwise-pf-project/
├── backend/                  # Core calculation engine, data structures & API/logic handlers
├── frontend/                 # User interface views, input forms & result displays
├── docs/                     # PF Lab Project Report, flowcharts & screenshots
├── .gitignore                # Excludes environment secrets, cache & build artifacts
└── README.md                 # Complete project documentation
