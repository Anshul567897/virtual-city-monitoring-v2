function updateAnalyticsClock() {
    const clockElement =
        document.getElementById("clock");

    if (!clockElement) {
        return;
    }

    const now = new Date();

    let hours = now.getHours();
    let minutes = now.getMinutes();

    const ampm =
        hours >= 12
            ? "PM"
            : "AM";

    hours = hours % 12;

    if (hours === 0) {
        hours = 12;
    }

    minutes =
        minutes < 10
            ? "0" + minutes
            : minutes;

    clockElement.textContent =
        `${hours}:${minutes} ${ampm}`;
}

updateAnalyticsClock();

setInterval(
    updateAnalyticsClock,
    1000
);


async function updateAnalyticsWeather() {

    const temperatureElement =
        document.getElementById("cityTemperature");

    const conditionElement =
        document.getElementById("cityWeatherCondition");

    const iconElement =
        document.getElementById("cityWeatherIcon");

    if (!temperatureElement) {
        return;
    }

    try {

        const response =
            await fetch(
                `/api/weather?t=${Date.now()}`,
                {
                    cache: "no-store"
                }
            );

        if (!response.ok) {

            throw new Error(
                `Weather API request failed: ${response.status}`
            );

        }

        const data =
            await response.json();

        if (!data.ok) {

            throw new Error(
                data.message ||
                "Unable to load weather data"
            );

        }

        if (
            data.temperature_c !== null &&
            data.temperature_c !== undefined
        ) {

            temperatureElement.textContent =
                `${Number(
                    data.temperature_c
                ).toFixed(1)} °C`;

        }

        if (
            conditionElement &&
            data.condition
        ) {

            conditionElement.textContent =
                data.condition;

        }

        if (
            iconElement &&
            data.condition_icon
        ) {

            iconElement.innerHTML =
                `<img
                    src="https:${data.condition_icon}"
                    alt="${data.condition || 'Weather'}"
                    style="
                        width: 28px;
                        height: 28px;
                        object-fit: contain;
                    "
                >`;

        }

    }

    catch (error) {

        console.error(
            "Analytics weather error:",
            error
        );

    }

}


updateAnalyticsWeather();

setInterval(
    updateAnalyticsWeather,
    60000
);


let analyticsBuildings = [];


async function loadAnalyticsBuildings() {

    try {

        const response =
            await fetch(
                "../city-buildings-live.json?t=" +
                Date.now(),
                {
                    cache: "no-store"
                }
            );

        if (!response.ok) {

            throw new Error(
                "Unable to load city building data."
            );

        }

        analyticsBuildings =
            await response.json();

        console.log(
            "Analytics building data loaded:",
            analyticsBuildings
        );

        updateFacilityKPIs();

        renderReadinessChart();

    }

    catch (error) {

        console.error(
            "Analytics building data error:",
            error
        );

    }

}


function updateFacilityKPIs() {

    const monitoredBuildings =
        analyticsBuildings.filter(
            building =>
                building.buildingId !== "riverfront" &&
                building.buildingId !== "command"
        );

    const total =
        monitoredBuildings.length;

    if (total === 0) {
        return;
    }

    const operational =
        monitoredBuildings.length;

    const readiness =
        Math.round(
            (operational / total) * 100
        );

    const operationalElement =
        document.getElementById(
            "operationalFacilitiesValue"
        );

    const operationalSub =
        document.getElementById(
            "operationalFacilitiesSub"
        );

    const healthElement =
        document.getElementById(
            "cityHealthValue"
        );

    const healthSub =
        document.getElementById(
            "cityHealthSub"
        );

    const availabilityElement =
        document.getElementById(
            "serviceAvailabilityValue"
        );

    if (operationalElement) {

        operationalElement.textContent =
            `${operational} / ${total}`;

    }

    if (operationalSub) {

        operationalSub.textContent =
            `${readiness}% currently operational`;

    }

    if (healthElement) {

        healthElement.textContent =
            `${readiness}%`;

    }

    if (healthSub) {

        healthSub.textContent =
            "Current facility readiness";

    }

    if (availabilityElement) {

        availabilityElement.textContent =
            `${readiness}%`;

    }

}


async function loadAnalyticsAlerts() {

    try {

        const response =
            await fetch(
                `/api/alerts/history?t=${Date.now()}`,
                {
                    credentials: "include",
                    cache: "no-store"
                }
            );

        if (!response.ok) {

            throw new Error(
                "Unable to load alerts."
            );

        }

        const data =
            await response.json();

        if (!data.ok) {

            throw new Error(
                data.message ||
                "Unable to load alert data."
            );

        }

        const alerts =
            data.alerts || [];

        const activeAlerts =
            alerts.filter(
                alert =>
                    String(
                        alert.status || ""
                    ).toLowerCase() === "active"
            );

            

        const periodSelect =
    document.getElementById(
        "analyticsPeriod"
    );


const selectedPeriod =
    periodSelect
        ? periodSelect.value
        : "7days";


const now =
    new Date();


const startOfToday =
    new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );


let periodStart;


if (
    selectedPeriod === "today"
) {

    periodStart =
        startOfToday;

}
else if (
    selectedPeriod === "30days"
) {

    periodStart =
        new Date(now);

    periodStart.setDate(
        periodStart.getDate() - 30
    );

}
else {

    periodStart =
        new Date(now);

    periodStart.setDate(
        periodStart.getDate() - 7
    );

}


/*
 * Count incidents by their
 * original creation date.
 *
 * Resolved incidents remain
 * in historical analytics.
 */

console.log(
    "ALL ALERTS FROM API:",
    alerts
);

const periodAlerts =
    alerts.filter(
        alert => {

            const createdAt =
                alert.created_at ||
                alert.createdAt ||
                alert.timestamp;


            if (!createdAt) {
                return false;
            }


            const incidentDate =
                new Date(createdAt);


            return (
                !Number.isNaN(
                    incidentDate.getTime()
                ) &&
                incidentDate >= periodStart &&
                incidentDate <= now
            );

        }
    );


const periodActiveAlerts =
    periodAlerts.filter(
        alert =>
            String(
                alert.status || ""
            )
            .trim()
            .toLowerCase() === "active"
    );


const periodResolvedAlerts =
    periodAlerts.filter(
        alert =>
            String(
                alert.status || ""
            )
            .trim()
            .toLowerCase() === "resolved"
    );


const totalIncidents =
    periodAlerts.length;


const activeIncidentCount =
    periodActiveAlerts.length;


const criticalIncidentCount =
    periodAlerts.filter(
        alert =>
            String(
                alert.severity || ""
            )
            .trim()
            .toLowerCase() === "critical"
    ).length;


const warningIncidentCount =
    periodAlerts.filter(
        alert =>
            String(
                alert.severity || ""
            )
            .trim()
            .toLowerCase() === "warning"
    ).length;


const resolvedIncidentCount =
    periodResolvedAlerts.length;


const totalElement =
    document.getElementById(
        "totalIncidentsValue"
    );


const incidentActiveElement =
    document.getElementById(
        "incidentActiveValue"
    );


const criticalElement =
    document.getElementById(
        "incidentCriticalValue"
    );


const warningElement =
    document.getElementById(
        "incidentWarningValue"
    );


const resolvedElement =
    document.getElementById(
        "incidentResolvedValue"
    );


if (totalElement) {

    totalElement.textContent =
        totalIncidents;

}


if (incidentActiveElement) {

    incidentActiveElement.textContent =
        activeIncidentCount;

}


if (criticalElement) {

    criticalElement.textContent =
        criticalIncidentCount;

}


if (warningElement) {

    warningElement.textContent =
        warningIncidentCount;

}


if (resolvedElement) {

    resolvedElement.textContent =
        resolvedIncidentCount;

}


/* =========================================================
   INCIDENT TYPE ANALYSIS
========================================================= */

const incidentTypes = {};


periodAlerts.forEach(
    alert => {

        const type =
            String(
                alert.alert_type ||
                "Other"
            ).trim();


        if (!incidentTypes[type]) {

            incidentTypes[type] =
                0;

        }


        incidentTypes[type]++;

    }
);


const typeChart =
    document.getElementById(
        "incidentTypeChart"
    );


if (typeChart) {

    const typeEntries =
        Object.entries(
            incidentTypes
        );


    if (
        typeEntries.length === 0
    ) {

        typeChart.innerHTML = `

            <div
                class="analytics-placeholder">

                <strong>
                    No incidents recorded
                </strong>

                <span>
                    No incidents occurred during the selected period.
                </span>

            </div>

        `;

    }
    else {

        const maxCount =
            Math.max(
                ...typeEntries.map(
                    ([, count]) =>
                        count
                )
            );


        typeChart.innerHTML =
            typeEntries
                .sort(
                    (a, b) =>
                        b[1] - a[1]
                )
                .map(
                    ([type, count]) => {

                        const percentage =
                            Math.round(
                                (
                                    count /
                                    maxCount
                                ) * 100
                            );


                        return `

                            <div
                                class="incident-type-row">

                                <span
                                    class="incident-type-name">

                                    ${type}

                                </span>


                                <div
                                    class="incident-type-track">

                                    <div
                                        class="incident-type-bar"
                                        style="
                                            width:
                                            ${percentage}%;
                                        ">
                                    </div>

                                </div>


                                <span
                                    class="incident-type-count">

                                    ${count}

                                </span>

                            </div>

                        `;

                    }
                )
                .join("");

    }

}


/* =========================================================
   INCIDENT SUMMARY
========================================================= */

const summary =
    document.getElementById(
        "incidentSummary"
    );


if (summary) {

    summary.innerHTML = `

        <div
            class="incident-summary-row">

            <span>
                Total recorded
            </span>

            <strong>
                ${totalIncidents}
            </strong>

        </div>


        <div
            class="incident-summary-row">

            <span>
                Currently active
            </span>

            <strong>
                ${activeIncidentCount}
            </strong>

        </div>


        <div
            class="incident-summary-row">

            <span>
                Critical
            </span>

            <strong>
                ${criticalIncidentCount}
            </strong>

        </div>


        <div
            class="incident-summary-row">

            <span>
                Warning
            </span>

            <strong>
                ${warningIncidentCount}
            </strong>

        </div>


        <div
            class="incident-summary-row">

            <span>
                Resolved
            </span>

            <strong>
                ${resolvedIncidentCount}
            </strong>

        </div>

    `;

}

        const criticalAlerts =
            activeAlerts.filter(
                alert =>
                    alert.severity === "Critical"
            );


        const activeElement =
            document.getElementById(
                "activeIncidentsValue"
            );


        const activeSub =
            document.getElementById(
                "activeIncidentsSub"
            );


        if (activeElement) {

            activeElement.textContent =
                activeAlerts.length;

        }


        if (activeSub) {

            activeSub.textContent =
                `${criticalAlerts.length} critical`;

        }


        const serviceAffectingTypes = [

            "Fire",

            "Power Failure",

            "Security Issue",

            "Medical Emergency",

            "Infrastructure Damage"

        ];


        const affectedServices =
            new Set();


        const serviceLocationMap = {

            "hospital":
                "hospital",

            "nova nagar citycare hospital":
                "hospital",

            "city hospital":
                "hospital",

            "police":
                "police station",

            "police station":
                "police station",

            "fire":
                "fire station",

            "fire station":
                "fire station",

            "power":
                "power plant",

            "power plant":
                "power plant",

            "park":
                "central park",

            "central park":
                "central park",

            "school":
                "school",

            "college":
                "college",

            "bus":
                "bus terminal",

            "bus terminal":
                "bus terminal",

            "railway":
                "railway station",

            "railway station":
                "railway station",

            "industry":
                "industrial area",

            "industrial":
                "industrial area",

            "industrial area":
                "industrial area",

            "weather":
                "weather station",

            "weather station":
                "weather station"

        };


        activeAlerts.forEach(
            alert => {

                if (
                    !serviceAffectingTypes.includes(
                        alert.alert_type
                    )
                ) {

                    return;

                }


                const location =
                    String(
                        alert.location || ""
                    )
                    .trim()
                    .toLowerCase();


                const serviceId =
                    serviceLocationMap[location];


                if (serviceId) {

                    affectedServices.add(
                        serviceId
                    );

                }

            }
        );


        renderSectorPerformance(
            affectedServices
        );


        const monitoredBuildings =
            analyticsBuildings.filter(
                building =>
                    building.buildingId !== "riverfront" &&
                    building.buildingId !== "command"
            );


        const totalServices =
            monitoredBuildings.length;


        const availableServices =
            Math.max(
                0,
                totalServices -
                affectedServices.size
            );


        const operationalFacilities =
            Math.max(
                0,
                monitoredBuildings.length -
                affectedServices.size
            );


        const operationalPercentage =
            monitoredBuildings.length > 0
                ? Math.round(
                    (
                        operationalFacilities /
                        monitoredBuildings.length
                    ) * 100
                )
                : 0;


        const operationalElement =
            document.getElementById(
                "operationalFacilitiesValue"
            );


        const operationalSub =
            document.getElementById(
                "operationalFacilitiesSub"
            );


        const healthElement =
            document.getElementById(
                "cityHealthValue"
            );


        const healthSub =
            document.getElementById(
                "cityHealthSub"
            );


        if (operationalElement) {

            operationalElement.textContent =
                `${operationalFacilities} / ${monitoredBuildings.length}`;

        }


        if (operationalSub) {

            operationalSub.textContent =
                `${operationalPercentage}% currently operational`;

        }


        if (healthElement) {

            healthElement.textContent =
                `${operationalPercentage}%`;

        }


        if (healthSub) {

            healthSub.textContent =
                "Based on active service incidents";

        }


        const servicePercentage =
            totalServices > 0
                ? Math.round(
                    (
                        availableServices /
                        totalServices
                    ) * 100
                )
                : 0;


        const availabilityElement =
            document.getElementById(
                "serviceAvailabilityValue"
            );


        const availabilitySub =
            document.getElementById(
                "serviceAvailabilitySub"
            );


        if (availabilityElement) {

            availabilityElement.textContent =
                `${servicePercentage}%`;

        }


        if (availabilitySub) {

            availabilitySub.textContent =
                `${availableServices} of ${totalServices} services available`;

        }


        renderBuildingPerformance(
            analyticsBuildings,
            alerts
        );

    }

    catch (error) {

        console.error(
            "Analytics alerts error:",
            error
        );

    }

}


async function loadAnalyticsData() {

    await loadAnalyticsBuildings();

    await loadAnalyticsAlerts();

}


loadAnalyticsData();


setInterval(
    loadAnalyticsAlerts,
    5000
);


function renderReadinessChart() {
        const chartContainer =
        document.getElementById(
            "readinessChart"
        );


    if (!chartContainer) {
        return;
    }


    if (
        !analyticsBuildings ||
        analyticsBuildings.length === 0
    ) {

        chartContainer.innerHTML = `

            <div
                class="analytics-placeholder">

                <div
                    class="analytics-placeholder-icon">

                    ⌁

                </div>


                <strong>

                    Historical data unavailable

                </strong>


                <span>

                    No facility history is currently available.

                </span>

            </div>

        `;

        return;

    }


    const records = [];


    analyticsBuildings.forEach(
        building => {

            if (
                !Array.isArray(
                    building.history
                )
            ) {

                return;

            }


            building.history.forEach(
                record => {

                    if (!record.timestamp) {
                        return;
                    }


                    records.push({

                        timestamp:
                            new Date(
                                record.timestamp
                            ),

                        status:
                            String(
                                record.status || ""
                            ).toLowerCase()

                    });

                }
            );

        }
    );


    if (records.length === 0) {

        chartContainer.innerHTML = `

            <div
                class="analytics-placeholder">

                <div
                    class="analytics-placeholder-icon">

                    ⌁

                </div>


                <strong>

                    Historical data unavailable

                </strong>


                <span>

                    No timestamped facility records were found.

                </span>

            </div>

        `;

        return;

    }


    records.sort(
        (a, b) =>
            a.timestamp - b.timestamp
    );


    const grouped = {};


    records.forEach(
        record => {

            const dateKey =
                record.timestamp
                    .toISOString()
                    .slice(0, 10);


            if (!grouped[dateKey]) {

                grouped[dateKey] = {

                    total: 0,

                    operational: 0

                };

            }


            grouped[dateKey].total++;


            if (
                record.status ===
                "operational"
            ) {

                grouped[dateKey].operational++;

            }

        }
    );


    const dates =
        Object.keys(grouped)
            .sort();


    const selectedDates =
        dates.slice(-7);


    if (selectedDates.length === 0) {
        return;
    }


    const chartData =
        selectedDates.map(
            date => {

                const item =
                    grouped[date];


                const readiness =
                    item.total > 0
                        ? (
                            item.operational /
                            item.total
                        ) * 100
                        : 0;


                return {

                    date,

                    readiness:
                        Math.round(
                            readiness
                        )

                };

            }
        );


    const width = 900;

    const height = 280;

    const left = 55;

    const right = 20;

    const top = 20;

    const bottom = 45;


    const chartWidth =
        width - left - right;


    const chartHeight =
        height - top - bottom;


    function getY(value) {

        return (

            top +

            (
                (100 - value) /
                100
            ) * chartHeight

        );

    }


    function getX(index) {

        if (
            chartData.length === 1
        ) {

            return (
                left +
                chartWidth / 2
            );

        }


        return (

            left +

            (
                index /
                (chartData.length - 1)
            ) * chartWidth

        );

    }


    const points =
        chartData.map(
            (item, index) => {

                return `${getX(index)},${getY(item.readiness)}`;

            }
        );


    const linePath =
        points.join(" ");


    const areaPath =
        `${left},${top + chartHeight}
         ${linePath}
         ${getX(chartData.length - 1)},${top + chartHeight}`;


    const gridValues =
        [0, 25, 50, 75, 100];


    const gridLines =
        gridValues.map(
            value => {

                const y =
                    getY(value);


                return `

                    <line
                        x1="${left}"
                        y1="${y}"
                        x2="${left + chartWidth}"
                        y2="${y}"
                        class="readiness-grid-line"
                    />


                    <text
                        x="${left - 10}"
                        y="${y + 4}"
                        text-anchor="end"
                        class="readiness-axis-label"
                    >

                        ${value}%

                    </text>

                `;

            }
        ).join("");


    const labels =
        chartData.map(
            (item, index) => {

                const date =
                    new Date(
                        item.date +
                        "T00:00:00"
                    );


                const label =
                    date.toLocaleDateString(
                        "en-IN",
                        {
                            day: "2-digit",
                            month: "short"
                        }
                    );


                return `

                    <text
                        x="${getX(index)}"
                        y="${height - 15}"
                        text-anchor="middle"
                        class="readiness-axis-label"
                    >

                        ${label}

                    </text>

                `;

            }
        ).join("");


    const dataPoints =
        chartData.map(
            (item, index) => {

                return `

                    <circle
                        cx="${getX(index)}"
                        cy="${getY(item.readiness)}"
                        r="3.5"
                        class="readiness-point"
                    >

                        <title>

                            ${item.date}:
                            ${item.readiness}% readiness

                        </title>

                    </circle>

                `;

            }
        ).join("");


    chartContainer.innerHTML = `

        <svg
            class="readiness-chart-svg"
            viewBox="0 0 ${width} ${height}"
            preserveAspectRatio="none"
        >

            ${gridLines}


            <polygon
                points="${areaPath}"
                class="readiness-area"
            />


            <polyline
                points="${linePath}"
                class="readiness-line"
            />


            ${dataPoints}


            ${labels}

        </svg>

    `;

}

function renderSectorPerformance(
    affectedServices
) {

    const sectors = {

        emergency: [

            "hospital",

            "police station",

            "fire station"

        ],

        utilities: [

            "power plant",

            "weather station"

        ],

        transport: [

            "bus terminal",

            "railway station"

        ],

        public: [

            "central park",

            "school",

            "college"

        ],

        infrastructure: [

            "industrial area"

        ]

    };


    function calculateSectorReadiness(
        services
    ) {

        if (!services.length) {

            return 100;

        }


        let affected = 0;

                services.forEach(
            service => {

                if (
                    affectedServices.has(
                        service
                    )
                ) {

                    affected++;

                }

            }
        );


        return Math.round(
            (
                (services.length - affected) /
                services.length

            ) * 100
        );

    }


    function updateSector(
        valueId,
        progressId,
        value
    ) {

        const valueElement =
            document.getElementById(
                valueId
            );


        const progressElement =
            document.getElementById(
                progressId
            );


        if (valueElement) {

            valueElement.textContent =
                `${value}%`;

        }


        if (progressElement) {

            progressElement.style.width =
                `${value}%`;

        }

    }


    updateSector(
        "emergencyValue",
        "emergencyProgress",
        calculateSectorReadiness(
            sectors.emergency
        )
    );


    updateSector(
        "utilitiesValue",
        "utilitiesProgress",
        calculateSectorReadiness(
            sectors.utilities
        )
    );


    updateSector(
        "transportValue",
        "transportProgress",
        calculateSectorReadiness(
            sectors.transport
        )
    );


    updateSector(
        "publicValue",
        "publicProgress",
        calculateSectorReadiness(
            sectors.public
        )
    );


    updateSector(
        "infrastructureValue",
        "infrastructureProgress",
        calculateSectorReadiness(
            sectors.infrastructure
        )
    );

}


function renderBuildingPerformance(
    buildings,
    alerts
) {

    const tableBody =
        document.getElementById(
            "buildingPerformanceBody"
        );


    const searchInput =
        document.getElementById(
            "buildingSearch"
        );


    const currentSearch =
        searchInput
            ? searchInput.value
                .trim()
                .toLowerCase()
            : "";


    if (!tableBody) {
        return;
    }


    const monitoredBuildings =
        buildings.filter(
            building =>
                building.buildingId !== "riverfront" &&
                building.buildingId !== "command"
        );


    if (
        monitoredBuildings.length === 0
    ) {

        tableBody.innerHTML = `

            <tr>

                <td
                    colspan="6"
                    class="building-table-empty">

                    No building data available.

                </td>

            </tr>

        `;

        return;

    }


    const categoryMap = {

        hospital:
            "Healthcare",

        police:
            "Emergency Services",

        fire:
            "Emergency Services",

        power:
            "Utilities",

        park:
            "Public Space",

        school:
            "Education",

        college:
            "Education",

        bus:
            "Transport",

        railway:
            "Transport",

        industry:
            "Industrial",

        weather:
            "Environment"

    };


    tableBody.innerHTML =
        monitoredBuildings
            .map(
                building => {

                    const buildingId =
                        String(
                            building.buildingId || ""
                        )
                        .trim()
                        .toLowerCase();


                    /*
                     * FIX:
                     * Add Alert stores the selected
                     * building in alert.location.
                     *
                     * This map connects the alert
                     * location to buildingId.
                     */

                    const alertLocationMap = {

                        "hospital":
                            "hospital",

                        "nova nagar citycare hospital":
                            "hospital",

                        "citycare hospital":
                            "hospital",

                        "city hospital":
                            "hospital",

                        "police":
                            "police",

                        "police station":
                            "police",

                        "fire":
                            "fire",

                        "fire station":
                            "fire",

                        "power":
                            "power",

                        "power plant":
                            "power",

                        "park":
                            "park",

                        "central park":
                            "park",

                        "school":
                            "school",

                        "college":
                            "college",

                        "bus":
                            "bus",

                        "bus terminal":
                            "bus",

                        "railway":
                            "railway",

                        "railway station":
                            "railway",

                        "industry":
                            "industry",

                        "industrial":
                            "industry",

                        "industrial area":
                            "industry",

                        "weather":
                            "weather",

                        "weather station":
                            "weather"

                    };


                    const buildingAlerts =
                        alerts.filter(
                            alert => {

                                const alertLocation =
                                    String(
                                        alert.location ||
                                        alert.building ||
                                        alert.buildingName ||
                                        ""
                                    )
                                    .trim()
                                    .toLowerCase();


                                const mappedBuildingId =
                                    alertLocationMap[
                                        alertLocation
                                    ];


                                return (
                                    mappedBuildingId ===
                                    buildingId
                                );

                            }
                        );


                    const activeBuildingAlerts =
                        buildingAlerts.filter(
                            alert =>
                                String(
                                    alert.status || ""
                                )
                                .trim()
                                .toLowerCase()
                                === "active"
                        );


                    let status =
                        "Operational";


                    if (
                        activeBuildingAlerts.length > 0
                    ) {

                        const hasCritical =
                            activeBuildingAlerts.some(
                                alert =>
                                    String(
                                        alert.severity || ""
                                    )
                                    .trim()
                                    .toLowerCase()
                                    === "critical"
                            );


                        status =
                            hasCritical
                                ? "Critical"
                                : "Warning";

                    }


                    const readiness =
                        status === "Critical"
                            ? 60
                            : status === "Warning"
                                ? 80
                                : 100;


                    const category =
                        categoryMap[buildingId] ||
                        "Infrastructure";


                    const updated =
                        building.updated_at ||
                        building.lastUpdated ||
                        building.timestamp ||
                        "Live";


                    const buildingName =
                        building.name ||
                        building.buildingName ||
                        "Unknown Building";


                    return `

                        <tr>

                            <td>

                                <span
                                    class="building-name">

                                    ${buildingName}

                                </span>

                            </td>


                            <td>

                                ${category}

                            </td>


                            <td>

                                <span
                                    class="building-status
                                    ${status.toLowerCase()}">

                                    ${status}

                                </span>

                            </td>


                            <td>

                                <div
                                    class="building-readiness">

                                    <div
                                        class="building-readiness-track">

                                        <div
                                            class="building-readiness-bar"
                                            style="width:${readiness}%;">

                                        </div>

                                    </div>


                                    <span
                                        class="building-readiness-value">

                                        ${readiness}%

                                    </span>

                                </div>

                            </td>


                            <td>

                                <span
                                    class="building-incident-count">

                                    ${activeBuildingAlerts.length}

                                </span>

                            </td>


                            <td>

                                ${updated}

                            </td>

                        </tr>

                    `;

                }

            )
            .join("");


    if (
        searchInput &&
        !searchInput.dataset.bound
    ) {

        searchInput.dataset.bound =
            "true";


        searchInput.addEventListener(
            "input",
            function () {

                filterBuildingRows(
                    this.value
                );

            }
        );

    }


    filterBuildingRows(
        currentSearch
    );

}


function filterBuildingRows(
    searchValue
) {

    const tableBody =
        document.getElementById(
            "buildingPerformanceBody"
        );


    if (!tableBody) {
        return;
    }


    const searchTerm =
        String(
            searchValue || ""
        )
        .trim()
        .toLowerCase();


    const rows =
        tableBody.querySelectorAll(
            "tr"
        );


    rows.forEach(
        row => {

            const text =
                row.textContent
                    .toLowerCase();


            row.style.display =
                text.includes(
                    searchTerm
                )
                    ? ""
                    : "none";

        }
    );

}

/* =========================================================
   DOWNLOAD ANALYTICS REPORT
========================================================= */

const downloadReportButton =
    document.getElementById(
        "downloadAnalyticsReport"
    );


if (downloadReportButton) {

    downloadReportButton.addEventListener(
        "click",
        async function () {

            try {

                downloadReportButton.disabled =
                    true;

                downloadReportButton.textContent =
                    "Preparing Report...";


                const periodSelect =
                    document.getElementById(
                        "analyticsPeriod"
                    );


                const selectedPeriod =
                    periodSelect
                        ? periodSelect.value
                        : "7days";


                const periodLabel =
                    selectedPeriod === "today"
                        ? "Today"
                        : selectedPeriod === "30days"
                            ? "Last 30 Days"
                            : "Last 7 Days";


                const response =
                    await fetch(
                        `/api/alerts/history?t=${Date.now()}`,
                        {
                            credentials:
                                "include",

                            cache:
                                "no-store"
                        }
                    );


                if (!response.ok) {

                    throw new Error(
                        "Unable to retrieve incident history."
                    );

                }


                const data =
                    await response.json();


                const alerts =
                    Array.isArray(
                        data.alerts
                    )
                        ? data.alerts
                        : [];


                const now =
                    new Date();


                const startOfToday =
                    new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        now.getDate()
                    );


                let periodStart;


                if (
                    selectedPeriod ===
                    "today"
                ) {

                    periodStart =
                        startOfToday;

                }
                else if (
                    selectedPeriod ===
                    "30days"
                ) {

                    periodStart =
                        new Date(now);

                    periodStart.setDate(
                        periodStart.getDate() - 30
                    );

                }
                else {

                    periodStart =
                        new Date(now);

                    periodStart.setDate(
                        periodStart.getDate() - 7
                    );

                }


                const periodAlerts =
                    alerts.filter(
                        alert => {

                            const createdAt =
                                alert.created_at ||
                                alert.createdAt ||
                                alert.timestamp;


                            if (!createdAt) {

                                return false;

                            }


                            const incidentDate =
                                new Date(
                                    createdAt
                                );


                            return (
                                !Number.isNaN(
                                    incidentDate.getTime()
                                ) &&
                                incidentDate >=
                                    periodStart &&
                                incidentDate <=
                                    now
                            );

                        }
                    );


                const total =
                    periodAlerts.length;


                const active =
                    periodAlerts.filter(
                        alert =>
                            String(
                                alert.status || ""
                            )
                            .trim()
                            .toLowerCase() ===
                            "active"
                    ).length;


                const resolved =
                    periodAlerts.filter(
                        alert =>
                            String(
                                alert.status || ""
                            )
                            .trim()
                            .toLowerCase() ===
                            "resolved"
                    ).length;


                const critical =
                    periodAlerts.filter(
                        alert =>
                            String(
                                alert.severity || ""
                            )
                            .trim()
                            .toLowerCase() ===
                            "critical"
                    ).length;


                const warning =
                    periodAlerts.filter(
                        alert =>
                            String(
                                alert.severity || ""
                            )
                            .trim()
                            .toLowerCase() ===
                            "warning"
                    ).length;


                let report =
                    "";


                report +=
                    "NOVA NAGAR\n";

                report +=
                    "CITY INCIDENT ANALYTICS REPORT\n";

                report +=
                    "========================================\n\n";


                report +=
                    `Analysis Period: ${periodLabel}\n`;

                report +=
                    `Generated: ${now.toLocaleString()}\n\n`;


                report +=
                    "INCIDENT SUMMARY\n";

                report +=
                    "----------------------------------------\n";

                report +=
                    `Total Incidents: ${total}\n`;

                report +=
                    `Currently Active: ${active}\n`;

                report +=
                    `Critical: ${critical}\n`;

                report +=
                    `Warning: ${warning}\n`;

                report +=
                    `Resolved: ${resolved}\n\n`;


                report +=
                    "INCIDENT DETAILS\n";

                report +=
                    "========================================\n\n";


                if (
                    periodAlerts.length === 0
                ) {

                    report +=
                        "No incidents recorded during the selected period.\n";

                }
                else {

                    periodAlerts.forEach(
                        (alert, index) => {

                            const created =
                                alert.created_at
                                    ? new Date(
                                        alert.created_at
                                    ).toLocaleString()
                                    : "N/A";


                            const resolvedAt =
                                alert.resolved_at
                                    ? new Date(
                                        alert.resolved_at
                                    ).toLocaleString()
                                    : "N/A";


                            report +=
                                `Incident ${index + 1}\n`;

                            report +=
                                `Date & Time: ${created}\n`;

                            report +=
                                `Location: ${alert.location || "N/A"}\n`;

                            report +=
                                `Incident Type: ${alert.alert_type || "N/A"}\n`;

                            report +=
                                `Severity: ${alert.severity || "N/A"}\n`;

                            report +=
                                `Title: ${alert.title || "N/A"}\n`;

                            report +=
                                `Status: ${alert.status || "N/A"}\n`;

                            report +=
                                `Resolved At: ${resolvedAt}\n`;

                            report +=
                                `Reported By: ${alert.reported_by || "N/A"}\n`;

                            report +=
                                `Description: ${alert.description || "N/A"}\n`;

                            report +=
                                "\n----------------------------------------\n\n";

                        }
                    );

                }


                const blob =
                    new Blob(
                        [report],
                        {
                            type:
                                "text/plain;charset=utf-8"
                        }
                    );


                const url =
                    URL.createObjectURL(
                        blob
                    );


                const link =
                    document.createElement(
                        "a"
                    );


                link.href =
                    url;


                link.download =
                    `Nova_Nagar_Incident_Report_${selectedPeriod}.txt`;


                document.body.appendChild(
                    link
                );


                link.click();


                link.remove();


                URL.revokeObjectURL(
                    url
                );


            }
            catch (error) {

                console.error(
                    "Report download failed:",
                    error
                );


                alert(
                    "Unable to generate the report. Please try again."
                );

            }
            finally {

                downloadReportButton.disabled =
                    false;

                downloadReportButton.textContent =
                    "↓ Download Report";

            }

        }
    );

}