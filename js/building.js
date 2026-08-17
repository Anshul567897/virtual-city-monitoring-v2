/* =========================================================
   NOVA NAGAR - BUILDING MONITORING
   Live metrics update every 5 seconds
========================================================= */

console.log("Nova Nagar building.js loaded");


/* =========================================================
   GLOBAL VARIABLES
========================================================= */

let buildings = [];
let building = null;

let metricHistory = {};

const MAX_GRAPH_POINTS = 12;

const params = new URLSearchParams(window.location.search);

const selectedCategory =
    params.get("category");

console.log(
    "Selected category:",
    selectedCategory
);


/* =========================================================
   NOVA NAGAR FACILITY INFORMATION
========================================================= */

const facilityData = {

    hospital: {
        name: "Nova Nagar CityCare Hospital",
        address: "12 Central Avenue, Central Zone, Nova Nagar",

        zone: "Central Zone",
        sector: "A-12",
        elevation: "560 m",

        head: {
            name: "Dr. Rahul Sharma",
            designation: "Medical Superintendent",
            phone: "+91 98765 10001",
            email: "rahul.sharma@novanagar.gov",
            availability: "Available — 24 × 7"
        },

        receptionist:
            "+91 98765 11001"
    },


    police: {
        name: "Nova Nagar Central Police Station",
        address: "8 Civic Square, Central Zone, Nova Nagar",

        zone: "Central Zone",
        sector: "B-04",
        elevation: "548 m",

        head: {
            name: "Inspector Amit Verma",
            designation: "Station House Officer",
            phone: "+91 98765 10002",
            email: "amit.verma@novanagar.gov",
            availability: "On Duty — 24 × 7"
        },

        receptionist:
            "+91 98765 11002"
    },


    fire: {
        name: "Nova Nagar Fire & Rescue Station",
        address: "21 Emergency Road, Central Zone, Nova Nagar",

        zone: "Central Zone",
        sector: "C-07",
        elevation: "552 m",

        head: {
            name: "Rajiv Mehta",
            designation: "Station Officer",
            phone: "+91 98765 10003",
            email: "rajiv.mehta@novanagar.gov",
            availability: "On Duty — 24 × 7"
        },

        receptionist:
            "+91 98765 11003"
    },


    powerplant: {
        name: "Nova Nagar Central Power Plant",
        address: "45 Energy Park Road, Industrial Zone, Nova Nagar",

        zone: "Industrial Zone",
        sector: "D-11",
        elevation: "575 m",

        head: {
            name: "Vikram Singh",
            designation: "Plant Manager",
            phone: "+91 98765 10004",
            email: "vikram.singh@novanagar.gov",
            availability: "On Duty — 24 × 7"
        },

        receptionist:
            "+91 98765 11004"
    },


    park: {
        name: "Nova Nagar Green Valley Park",
        address: "5 Garden Boulevard, Central Zone, Nova Nagar",

        zone: "Central Zone",
        sector: "E-03",
        elevation: "542 m",

        head: {
            name: "Neha Kapoor",
            designation: "Park Manager",
            phone: "+91 98765 10005",
            email: "neha.kapoor@novanagar.gov",
            availability: "Available — 8 AM to 6 PM"
        },

        receptionist:
            "+91 98765 11005"
    },


    school: {
        name: "Nova Nagar Public School",
        address: "17 Education Road, East Zone, Nova Nagar",

        zone: "East Zone",
        sector: "F-08",
        elevation: "555 m",

        head: {
            name: "Mrs. Priya Mehta",
            designation: "Principal",
            phone: "+91 98765 10006",
            email: "priya.mehta@novanagar.gov",
            availability: "Available — 8 AM to 4 PM"
        },

        receptionist:
            "+91 98765 11006"
    },


    college: {
        name: "Nova Nagar Institute of Technology",
        address: "32 Knowledge Avenue, East Zone, Nova Nagar",

        zone: "East Zone",
        sector: "G-06",
        elevation: "559 m",

        head: {
            name: "Dr. Arjun Patel",
            designation: "Dean",
            phone: "+91 98765 10007",
            email: "arjun.patel@novanagar.gov",
            availability: "Available — 9 AM to 5 PM"
        },

        receptionist:
            "+91 98765 11007"
    },


    bus: {
        name: "Nova Nagar Central Bus Terminal",
        address: "2 Transit Avenue, Central Zone, Nova Nagar",

        zone: "Central Zone",
        sector: "H-02",
        elevation: "545 m",

        head: {
            name: "Sanjay Kumar",
            designation: "Terminal Manager",
            phone: "+91 98765 10008",
            email: "sanjay.kumar@novanagar.gov",
            availability: "On Duty — 24 × 7"
        },

        receptionist:
            "+91 98765 11008"
    },


    railway: {
        name: "Nova Nagar Central Railway Station",
        address: "1 Railway Road, Transit Zone, Nova Nagar",

        zone: "Transit Zone",
        sector: "I-01",
        elevation: "547 m",

        head: {
            name: "Rajesh Kumar",
            designation: "Station Manager",
            phone: "+91 98765 10009",
            email: "rajesh.kumar@novanagar.gov",
            availability: "On Duty — 24 × 7"
        },

        receptionist:
            "+91 98765 11009"
    },


    industrial: {
        name: "Nova Nagar Industrial Complex",
        address: "70 Industrial Estate Road, Industrial Zone, Nova Nagar",

        zone: "Industrial Zone",
        sector: "J-14",
        elevation: "580 m",

        head: {
            name: "Vikram Singh",
            designation: "Industrial Zone Manager",
            phone: "+91 98765 10010",
            email: "vikram.singh@novanagar.gov",
            availability: "On Duty — 24 × 7"
        },

        receptionist:
            "+91 98765 11010"
    },


    weather: {
        name: "Nova Nagar Meteorological Station",
        address: "14 Climate Research Road, North Zone, Nova Nagar",

        zone: "North Zone",
        sector: "K-05",
        elevation: "610 m",

        head: {
            name: "Dr. Ananya Rao",
            designation: "Station Director",
            phone: "+91 98765 10011",
            email: "ananya.rao@novanagar.gov",
            availability: "On Duty — 24 × 7"
        },

        receptionist:
            "+91 98765 11011"
    }

};


/* =========================================================
   METRIC DISPLAY NAMES
========================================================= */

const metricNames = {

    bedsOccupied:
        "Beds Occupied",

    icuAvailable:
        "ICU Available",

    ambulancesAvailable:
        "Ambulances Available",

    staffOnDuty:
        "Staff On Duty",

    emergencyCasesToday:
        "Emergency Cases",

    oxygenLevelPercent:
        "Oxygen Level",

    officersOnDuty:
        "Officers On Duty",

    patrolCarsAvailable:
        "Patrol Cars",

    activeIncidents:
        "Active Incidents",

    crimeRateIndex:
        "Crime Rate",

    avgResponseTimeMin:
        "Response Time",

    firetrucksAvailable:
        "Fire Trucks",

    firefightersOnDuty:
        "Firefighters",

    activeCalls:
        "Active Calls",

    waterReservePercent:
        "Water Reserve",

    powerOutput:
        "Power Output",

    loadPercent:
        "Load",

    visitorsToday:
        "Visitors",

    attendancePercent:
        "Attendance",

    passengersToday:
        "Passengers",

    trainsToday:
        "Trains",

    temperature:
        "Temperature",

    humidity:
        "Humidity",

    rainfall:
        "Rainfall"
};


/* =========================================================
   LOAD BUILDING DATA
========================================================= */

async function loadBuildings() {

    try {

        /*
         * Your current data file is city-buildings-data.json.
         */

        const response =
            await fetch("city-buildings-data.json");

        if (!response.ok) {

            throw new Error(
                "Unable to load city-buildings-data.json"
            );
        }

        const data =
            await response.json();

        console.log(
            "Building data loaded:",
            data
        );


        buildings =
            data.filter(
                item =>
                    item.category === selectedCategory
            );


        if (buildings.length === 0) {

            document.getElementById(
                "buildingName"
            ).textContent =
                "No Facility Found";

            return;
        }


        /*
         * Keep the first facility for this category.
         * Existing building IDs remain untouched.
         */

        building = buildings[0];


        setupStaticInformation();

        setupInitialMetrics();

        // await updateAlertStatus();

        updateLastUpdated();

        drawCharts();

    }
    catch (error) {

        console.error(
            "Building loading error:",
            error
        );

        document.getElementById(
            "buildingName"
        ).textContent =
            "Unable To Load Facility";

    }

}


/* =========================================================
   STATIC INFORMATION
========================================================= */

function setupStaticInformation() {

    const custom =
        facilityData[selectedCategory] || {};


    /*
     * Building name
     */

    document.getElementById(
        "buildingName"
    ).textContent =
        custom.name ||
        building.name;


    /*
     * Category
     */

    document.getElementById(
        "buildingCategory"
    ).textContent =
        selectedCategory
            .replace(/[-_]/g, " ")
            .toUpperCase();


    /*
     * Address
     */

    document.getElementById(
        "buildingAddress"
    ).textContent =
        custom.address ||
        "Nova Nagar";


    /*
     * Static information
     */

    const staticInfo =
        building.staticInfo || {};


    setText(
        "facilityType",
        getFacilityType()
    );


    setText(
        "facilityCapacity",
        getCapacity(staticInfo)
    );


    setText(
        "facilityEstablished",
        staticInfo.established ||
        "—"
    );


    setText(
        "facilityDepartments",
        getDepartments(staticInfo)
    );


    setText(
        "facilityReception",
        custom.receptionist ||
        "—"
    );


    /*
     * Location
     */

    setText(
        "latitude",
        building.location?.lat ??
        "—"
    );


    setText(
        "longitude",
        building.location?.lng ??
        "—"
    );


    setText(
        "locationZone",
        custom.zone ||
        "Nova Nagar"
    );


    setText(
        "locationSector",
        custom.sector ||
        "—"
    );


    setText(
        "locationElevation",
        custom.elevation ||
        "—"
    );


    /*
     * Facility head
     */

    if (custom.head) {

        setText(
            "headName",
            custom.head.name
        );

        setText(
            "headDesignation",
            custom.head.designation
        );

        setText(
            "headPhone",
            custom.head.phone
        );

        setText(
            "headEmail",
            custom.head.email
        );

        setText(
            "availabilityText",
            custom.head.availability
        );


        const initials =
            custom.head.name
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map(word => word[0])
                .join("")
                .toUpperCase();


        setText(
            "headInitials",
            initials
        );

    }

}


/* =========================================================
   STATIC HELPERS
========================================================= */

function getFacilityType() {

    const types = {

        hospital:
            "Government Hospital",

        police:
            "Police Station",

        fire:
            "Fire & Rescue Station",

        powerplant:
            "Power Generation Plant",

        park:
            "Public Park",

        school:
            "Public School",

        college:
            "Technical Institute",

        bus:
            "Bus Terminal",

        railway:
            "Railway Station",

        industrial:
            "Industrial Complex",

        weather:
            "Meteorological Station"

    };

    return types[selectedCategory] ||
        "City Facility";
}


function getCapacity(info) {

    if (info.totalBeds !== undefined) {

        return `${info.totalBeds} Beds`;
    }

    if (info.jurisdictionAreaKm2 !== undefined) {

        return `${info.jurisdictionAreaKm2} km²`;
    }

    if (info.vehicleBays !== undefined) {

        return `${info.vehicleBays} Vehicle Bays`;
    }

    return "City Facility";

}


function getDepartments(info) {

    if (Array.isArray(info.specialties)) {

        return info.specialties.join(", ");
    }

    if (selectedCategory === "police") {

        return "Patrol, Investigation, Emergency";
    }

    if (selectedCategory === "fire") {

        return "Fire Response, Rescue, Emergency";
    }

    if (selectedCategory === "school") {

        return "Primary, Secondary, Administration";
    }

    if (selectedCategory === "college") {

        return "Engineering, Science, Administration";
    }

    return "Operations, Administration";

}


/* =========================================================
   INITIAL LIVE METRICS
========================================================= */

function setupInitialMetrics() {

    const baseline =
        building.baselineMetrics || {};


    metricHistory = {};


    Object.keys(baseline)
        .forEach(key => {

            const value =
                numericValue(
                    baseline[key]
                );


            if (value === null) {

                return;
            }


            metricHistory[key] = [];


            /*
             * Fill initial graph history.
             * This prevents an empty graph on first load.
             */

            for (
                let i = 0;
                i < MAX_GRAPH_POINTS;
                i++
            ) {

                metricHistory[key].push(
                    slightlyVary(
                        value,
                        key
                    )
                );

            }

        });


    updateLiveMetrics();

}


/* =========================================================
   LIVE METRICS
========================================================= */

function updateLiveMetrics() {

    const baseline =
        building.baselineMetrics || {};


    const metricDiv =
        document.getElementById(
            "liveMetrics"
        );


    if (!metricDiv) {

        return;
    }


    metricDiv.innerHTML = "";


    const keys =
        Object.keys(baseline);


    if (keys.length === 0) {

        metricDiv.innerHTML =
            `<div class="metric-loading">
                No live metrics available
             </div>`;

        return;
    }


    keys.slice(0, 5)
        .forEach(key => {

            const baseValue =
                numericValue(
                    baseline[key]
                );


            if (baseValue === null) {

                return;
            }


            const value =
                generateLiveValue(
                    baseValue,
                    key
                );


            metricHistory[key] =
                metricHistory[key] || [];


            metricHistory[key].push(value);


            if (
                metricHistory[key].length >
                MAX_GRAPH_POINTS
            ) {

                metricHistory[key].shift();

            }


            const state =
                getMetricState(
                    value,
                    key
                );


            const label =
                metricNames[key] ||
                formatLabel(key);


            const displayValue =
                formatMetricValue(
                    value,
                    key
                );


            metricDiv.innerHTML += `

                <div class="metric-item">

                    <div class="metric-info">

                        <span class="metric-name">
                            ${label}
                        </span>

                        <div class="metric-value ${state}">
                            ${displayValue}
                        </div>

                    </div>

                    <span
                        class="metric-indicator ${state}">
                    </span>

                </div>

            `;

        });


    updateChartHeaders();

    drawCharts();

}


/* =========================================================
   GENERATE LIVE VALUE
========================================================= */

function generateLiveValue(
    baseValue,
    key
) {

    let variation = 0;


    /*
     * Small realistic variation.
     * The source JSON provides baselineMetrics,
     * not a history array.
     */

    if (
        key.includes("Percent") ||
        key.includes("Rate") ||
        key.includes("Index")
    ) {

        variation =
            (Math.random() - 0.5) * 4;

    }
    else if (
        key.includes("Time") ||
        key.includes("Min")
    ) {

        variation =
            (Math.random() - 0.5) * 2;

    }
    else {

        variation =
            (Math.random() - 0.5) * 2;

    }


    let result =
        baseValue + variation;


    /*
     * Keep integer metrics integer.
     */

    if (
        !key.includes("Percent") &&
        !key.includes("Rate")
    ) {

        result =
            Math.round(result);

    }


    /*
     * Percentage boundaries.
     */

    if (
        key.includes("Percent")
    ) {

        result =
            Math.max(
                0,
                Math.min(
                    100,
                    result
                )
            );

    }


    return result;
}


/* =========================================================
   GRAPH HISTORY
========================================================= */

function slightlyVary(
    value,
    key
) {

    if (
        key.includes("Percent")
    ) {

        return Math.max(
            0,
            Math.min(
                100,
                value +
                (Math.random() - 0.5) * 4
            )
        );

    }


    return Math.max(
        0,
        value +
        (Math.random() - 0.5) * 2
    );

}


/* =========================================================
   METRIC STATE
========================================================= */

function getMetricState(
    value,
    key
) {

    /*
     * Percentage metrics:
     *
     * 0-75  = green
     * 76-90 = orange
     * 91+   = red
     */

    if (
        key.includes("Percent")
    ) {

        if (value >= 91) {

            return "critical";

        }

        if (value >= 76) {

            return "warning";

        }

        return "normal";

    }


    /*
     * Response time:
     *
     * <= 8 minutes = green
     * <= 15         = orange
     * > 15          = red
     */

    if (
        key.includes("ResponseTime") ||
        key.includes("avgResponseTime")
    ) {

        if (value > 15) {

            return "critical";

        }

        if (value > 8) {

            return "warning";

        }

        return "normal";

    }


    /*
     * Active incidents / calls
     */

    if (
        key === "activeIncidents" ||
        key === "activeCalls"
    ) {

        if (value >= 8) {

            return "critical";

        }

        if (value >= 4) {

            return "warning";

        }

        return "normal";

    }


    /*
     * Crime index
     */

    if (
        key === "crimeRateIndex"
    ) {

        if (value >= 80) {

            return "critical";

        }

        if (value >= 60) {

            return "warning";

        }

        return "normal";

    }


    /*
     * Default.
     */

    return "normal";

}


/* =========================================================
   METRIC FORMAT
========================================================= */

function formatMetricValue(
    value,
    key
) {

    if (
        key.includes("Percent")
    ) {

        return `${Math.round(value)}%`;

    }


    if (
        key.includes("Time") ||
        key.includes("Min")
    ) {

        return `${Math.round(value)} min`;

    }


    return Math.round(value);
}


/* =========================================================
   CHART HEADERS
========================================================= */

function updateChartHeaders() {

    const keys =
        Object.keys(
            metricHistory
        );


    if (keys.length < 2) {

        return;
    }


    const key1 =
        keys[0];

    const key2 =
        keys[1];


    const values1 =
        metricHistory[key1];


    const values2 =
        metricHistory[key2];


    const latest1 =
        values1[
            values1.length - 1
        ];


    const latest2 =
        values2[
            values2.length - 1
        ];


    setText(
        "trendTitle1",
        metricNames[key1] ||
        formatLabel(key1)
    );


    setText(
        "trendCurrent1",
        formatMetricValue(
            latest1,
            key1
        )
    );


    setText(
        "trendStatus1",
        getMetricState(
            latest1,
            key1
        ).toUpperCase()
    );


    setText(
        "trendTitle2",
        metricNames[key2] ||
        formatLabel(key2)
    );


    setText(
        "trendCurrent2",
        formatMetricValue(
            latest2,
            key2
        )
    );


    setText(
        "trendStatus2",
        getMetricState(
            latest2,
            key2
        ).toUpperCase()
    );


    updateTrendStatusStyle(
        "trendStatus1",
        getMetricState(
            latest1,
            key1
        )
    );


    updateTrendStatusStyle(
        "trendStatus2",
        getMetricState(
            latest2,
            key2
        )
    );

}


/* =========================================================
   TREND STATUS STYLE
========================================================= */

function updateTrendStatusStyle(
    id,
    state
) {

    const element =
        document.getElementById(id);


    if (!element) {

        return;
    }


    element.className =
        "trend-status";


    if (state === "warning") {

        element.style.background =
            "rgba(255, 173, 66, 0.12)";

        element.style.color =
            "#ffad42";

    }
    else if (state === "critical") {

        element.style.background =
            "rgba(255, 93, 108, 0.12)";

        element.style.color =
            "#ff5d6c";

    }
    else {

        element.style.background =
            "rgba(50, 213, 131, 0.12)";

        element.style.color =
            "#32d583";

    }

}


/* =========================================================
   DRAW BOTH GRAPHS
========================================================= */

function drawCharts() {

    const keys =
        Object.keys(
            metricHistory
        );


    if (keys.length === 0) {

        return;
    }


    drawChart(
        "trendChart1",
        metricHistory[keys[0]],
        keys[0]
    );


    if (keys.length > 1) {

        drawChart(
            "trendChart2",
            metricHistory[keys[1]],
            keys[1]
        );

    }

}


/* =========================================================
   CANVAS GRAPH
========================================================= */

function drawChart(
    canvasId,
    values,
    key
) {

    const canvas =
        document.getElementById(
            canvasId
        );


    if (!canvas || !values) {

        return;
    }


    const rect =
        canvas.getBoundingClientRect();


    const width =
        Math.max(
            250,
            rect.width
        );


    const height =
        Math.max(
            150,
            rect.height
        );


    const dpr =
        window.devicePixelRatio ||
        1;


    canvas.width =
        width * dpr;

    canvas.height =
        height * dpr;


    const ctx =
        canvas.getContext("2d");


    ctx.scale(
        dpr,
        dpr
    );


    ctx.clearRect(
        0,
        0,
        width,
        height
    );


    /*
     * Chart padding
     */

    const padding = {
        top: 12,
        right: 10,
        bottom: 10,
        left: 10
    };


    const chartWidth =
        width -
        padding.left -
        padding.right;


    const chartHeight =
        height -
        padding.top -
        padding.bottom;


    const minValue =
        Math.min(...values);


    const maxValue =
        Math.max(...values);


    const range =
        maxValue - minValue ||
        1;


    /*
     * Grid lines
     */

    ctx.strokeStyle =
        "rgba(148,163,184,0.10)";

    ctx.lineWidth = 1;


    for (
        let i = 0;
        i < 4;
        i++
    ) {

        const y =
            padding.top +
            (
                chartHeight *
                i /
                3
            );


        ctx.beginPath();

        ctx.moveTo(
            padding.left,
            y
        );

        ctx.lineTo(
            width -
            padding.right,
            y
        );

        ctx.stroke();

    }


    /*
     * Points
     */

    const points =
        values.map(
            (value, index) => {

                const x =
                    padding.left +
                    (
                        chartWidth *
                        index /
                        Math.max(
                            values.length - 1,
                            1
                        )
                    );


                const y =
                    padding.top +
                    chartHeight -
                    (
                        (
                            value -
                            minValue
                        ) /
                        range
                    ) *
                    chartHeight;


                return {
                    x,
                    y
                };

            }
        );


    /*
     * Determine current state
     */

    const latest =
        values[
            values.length - 1
        ];


    const state =
        getMetricState(
            latest,
            key
        );


    let lineColor =
        "#32d583";


    if (state === "warning") {

        lineColor =
            "#ffad42";

    }
    else if (
        state === "critical"
    ) {

        lineColor =
            "#ff5d6c";

    }


    /*
     * Area fill
     */

    const gradient =
        ctx.createLinearGradient(
            0,
            padding.top,
            0,
            height
        );


    gradient.addColorStop(
        0,
        state === "critical"
            ? "rgba(255,93,108,0.20)"
            : state === "warning"
                ? "rgba(255,173,66,0.20)"
                : "rgba(50,213,131,0.20)"
    );


    gradient.addColorStop(
        1,
        "rgba(0,0,0,0)"
    );


    ctx.beginPath();


    points.forEach(
        (point, index) => {

            if (index === 0) {

                ctx.moveTo(
                    point.x,
                    point.y
                );

            }
            else {

                ctx.lineTo(
                    point.x,
                    point.y
                );

            }

        }
    );


    ctx.lineTo(
        points[
            points.length - 1
        ].x,
        height -
        padding.bottom
    );


    ctx.lineTo(
        points[0].x,
        height -
        padding.bottom
    );


    ctx.closePath();


    ctx.fillStyle =
        gradient;

    ctx.fill();


    /*
     * Main line
     */

    ctx.beginPath();


    points.forEach(
        (point, index) => {

            if (index === 0) {

                ctx.moveTo(
                    point.x,
                    point.y
                );

            }
            else {

                ctx.lineTo(
                    point.x,
                    point.y
                );

            }

        }
    );


    ctx.strokeStyle =
        lineColor;

    ctx.lineWidth = 2.5;

    ctx.lineJoin = "round";

    ctx.lineCap = "round";

    ctx.stroke();


    /*
     * Points
     */

    points.forEach(
        (point, index) => {

            ctx.beginPath();

            ctx.arc(
                point.x,
                point.y,
                index === points.length - 1
                    ? 4
                    : 2.5,
                0,
                Math.PI * 2
            );


            ctx.fillStyle =
                lineColor;

            ctx.fill();

        }
    );

}


/* =========================================================
   ALERT API
========================================================= */

async function updateAlertStatus() {

    /*
     * We attempt the API first.
     *
     * If your Flask route is /api/alerts,
     * this will automatically use it.
     *
     * If the endpoint isn't available,
     * the building's existing status is used
     * as a fallback.
     */

    try {

        const response =
            await fetch(
                "/api/alerts",
                {
                    cache: "no-store"
                }
            );


        if (!response.ok) {

            throw new Error(
                "Alert API unavailable"
            );

        }


        const data =
            await response.json();


        console.log(
            "Alert API:",
            data
        );


        const status =
            determineAlertStatus(
                data
            );


        applyBuildingStatus(
            status
        );


    }
    catch (error) {

        console.warn(
            "Alert API unavailable. Using facility status.",
            error
        );


        /*
         * Fallback to the existing JSON status.
         */

        applyBuildingStatus(
            building.status ||
            "Operational"
        );

    }

}


/* =========================================================
   DETERMINE ALERT STATUS
========================================================= */

function determineAlertStatus(
    data
) {

    /*
     * Handle common API formats.
     */

    let alerts = [];


    if (Array.isArray(data)) {

        alerts = data;

    }
    else if (
        Array.isArray(data.alerts)
    ) {

        alerts = data.alerts;

    }
    else if (
        Array.isArray(data.data)
    ) {

        alerts = data.data;

    }


    /*
     * If API returns an overall status.
     */

    if (
        typeof data.status === "string"
    ) {

        return data.status;

    }


    /*
     * Find alerts belonging to
     * this building/category.
     */

    const relevant =
        alerts.filter(
            alert => {

                if (
                    alert.resolved === true
                ) {

                    return false;

                }

                if (
                    alert.status === "resolved" ||
                    alert.status === "Resolved"
                ) {

                    return false;

                }


                const category =
                    String(
                        alert.category ||
                        alert.buildingCategory ||
                        alert.type ||
                        ""
                    ).toLowerCase();


                const buildingId =
                    String(
                        alert.buildingId ||
                        alert.building ||
                        ""
                    ).toLowerCase();


                return (
                    category ===
                    String(
                        selectedCategory
                    ).toLowerCase()
                )
                ||
                buildingId ===
                    String(
                        building?.buildingId ||
                        ""
                    ).toLowerCase();

            }
        );


    if (relevant.length === 0) {

        return "Operational";

    }


    /*
     * Critical takes priority.
     */

    if (
        relevant.some(
            alert =>
                String(
                    alert.severity ||
                    alert.level ||
                    alert.status ||
                    ""
                ).toLowerCase()
                === "critical"
        )
    ) {

        return "Critical";

    }


    if (
        relevant.some(
            alert =>
                String(
                    alert.severity ||
                    alert.level ||
                    alert.status ||
                    ""
                ).toLowerCase()
                === "warning"
        )
    ) {

        return "Warning";

    }


    return "Warning";

}


/* =========================================================
   APPLY BUILDING STATUS
========================================================= */

function applyBuildingStatus(
    status
) {

    const statusElement =
        document.getElementById(
            "buildingStatus"
        );


    const textElement =
        document.getElementById(
            "statusText"
        );


    const subtextElement =
        document.getElementById(
            "statusSubtext"
        );


    if (!statusElement) {

        return;
    }


    const normalized =
        String(
            status ||
            "Operational"
        ).toLowerCase();


    statusElement.classList.remove(
        "warning",
        "critical"
    );


    if (
        normalized === "critical"
    ) {

        statusElement.classList.add(
            "critical"
        );

        textElement.textContent =
            "CRITICAL";

        subtextElement.textContent =
            "Immediate attention required";

    }
    else if (
        normalized === "warning"
    ) {

        statusElement.classList.add(
            "warning"
        );

        textElement.textContent =
            "WARNING";

        subtextElement.textContent =
            "Attention required";

    }
    else {

        textElement.textContent =
            "OPERATIONAL";

        subtextElement.textContent =
            "All systems operating normally";

    }

}


/* =========================================================
   LAST UPDATED
========================================================= */

function updateLastUpdated() {

    const element =
        document.getElementById(
            "lastUpdated"
        );


    if (!element) {

        return;
    }


    element.textContent =
        new Date().toLocaleTimeString(
            "en-IN",
            {
                timeZone: "Asia/Kolkata",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true
            }
        );

}


/* =========================================================
   EVERY 5 SECONDS
========================================================= */

/* =========================================================
   EVERY 5 SECONDS
========================================================= */

setInterval(
    () => {

        if (!building) {
            return;
        }

        /*
         * Only live metrics change.
         */

        updateLiveMetrics();

        /*
         * Update header timestamp.
         */

        updateLastUpdated();

    },
    5000
);

/* =========================================================
   REDRAW CHART WHEN WINDOW RESIZES
========================================================= */

window.addEventListener(
    "resize",
    () => {

        drawCharts();

    }
);


/* =========================================================
   UTILITY FUNCTIONS
========================================================= */

function setText(
    id,
    value
) {

    const element =
        document.getElementById(id);


    if (element) {

        element.textContent =
            value ?? "—";

    }

}


function numericValue(
    value
) {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {

        return null;
    }


    const number =
        Number(value);


    return Number.isFinite(number)
        ? number
        : null;

}


function formatLabel(
    text
) {

    return String(text)
        .replace(
            /([A-Z])/g,
            " $1"
        )
        .replace(
            /^./,
            char =>
                char.toUpperCase()
        );

}


/* =========================================================
   START
========================================================= */

loadBuildings();

/* =========================================================
   BUILDING STATUS — SYNC WITH MAIN CITY ALERT API
========================================================= */

async function updateBuildingOperationalStatus() {

    const statusElement =
        document.getElementById("buildingStatus");

    const statusText =
        document.getElementById("statusText");

    const statusSubtext =
        document.getElementById("statusSubtext");

    if (!statusText) {
        return;
    }

    /*
       Get building category from URL.

       Examples:

       building.html?category=hospital
       building.html?category=police
       building.html?category=industry
    */

    const params =
        new URLSearchParams(
            window.location.search
        );

    const category =
        String(
            params.get("category") || ""
        )
        .trim()
        .toLowerCase();


    /*
       Convert URL category to the
       same service name used by alerts.
    */

    const serviceMap = {

        hospital:
            "hospital",

        police:
            "police station",

        fire:
            "fire station",

        powerplant:
            "power plant",

        park:
            "central park",

        school:
            "school",

        college:
            "college",

        bus:
            "bus terminal",

        railway:
            "railway station",

        industry:
            "industrial area",

        weather:
            "weather station"
    };


    const serviceName =
        serviceMap[category];


    try {

        const response =
            await fetch(
                `/api/alerts?t=${Date.now()}`,
                {
                    method: "GET",
                    credentials: "include",
                    cache: "no-store"
                }
            );


        if (!response.ok) {

            throw new Error(
                `Alert API returned ${response.status}`
            );

        }


        const data =
            await response.json();


        if (!data.ok) {

            throw new Error(
                data.message ||
                "Unable to load alerts"
            );

        }


        const alerts =
            Array.isArray(data.alerts)
                ? data.alerts
                : [];


        /*
           Find an ACTIVE alert affecting
           this building.

           Only the same service-affecting
           alert types used by the main
           webpage are considered.
        */

        const serviceAffectingTypes = [

            "Fire",

            "Power Failure",

            "Security Issue",

            "Medical Emergency",

            "Infrastructure Damage"

        ];


        const activeAlert =
            alerts.find(alert => {

                if (
                    String(
                        alert.status || ""
                    )
                    .trim()
                    .toLowerCase()
                    !== "active"
                ) {

                    return false;

                }


                if (
                    !serviceAffectingTypes.includes(
                        alert.alert_type
                    )
                ) {

                    return false;

                }


                const location =
                    String(
                        alert.location || ""
                    )
                    .trim()
                    .toLowerCase();


                return (
                    location === serviceName
                );

            });


        /*
           NO ACTIVE ALERT
           =========================
        */

        if (!activeAlert) {

            statusText.textContent =
                "OPERATIONAL";

            statusSubtext.textContent =
                "All systems operating normally";


            if (statusElement) {

                statusElement.classList.remove(
                    "warning",
                    "critical"
                );

                statusElement.classList.add(
                    "operational"
                );

            }

            return;

        }


        /*
           ACTIVE WARNING
           =========================
        */

        const severity =
            String(
                activeAlert.severity || "Warning"
            )
            .trim()
            .toLowerCase();


        if (
            severity === "critical"
        ) {

            statusText.textContent =
                "CRITICAL";

            statusSubtext.textContent =
                "Immediate attention required";


            if (statusElement) {

                statusElement.classList.remove(
                    "operational",
                    "warning"
                );

                statusElement.classList.add(
                    "critical"
                );

            }

        }

        else {

            statusText.textContent =
                "WARNING";

            statusSubtext.textContent =
                "Service requires attention";


            if (statusElement) {

                statusElement.classList.remove(
                    "operational",
                    "critical"
                );

                statusElement.classList.add(
                    "warning"
                );

            }

        }

    }

    catch (error) {

        console.error(
            "Building status error:",
            error
        );

    }

}

updateBuildingOperationalStatus();

setInterval(
    updateBuildingOperationalStatus,
    5000
);