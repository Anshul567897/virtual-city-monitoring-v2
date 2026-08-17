/* =========================================
   OVERALL CITY DASHBOARD
========================================= */


/* =========================================
   CONFIGURATION
========================================= */

const BUILDINGS_DATA_URL =
    "../city-buildings-live.json";

const ALERTS_API_URL =
    "/api/alerts";


/* =========================================
   SERVICE CONFIGURATION
========================================= */

const SERVICE_CONFIG = [

    {
        id: "hospital",
        name: "Hospital",
        icon: "🏥"
    },

    {
        id: "police",
        name: "Police Station",
        icon: "🚓"
    },

    {
        id: "fire",
        name: "Fire Station",
        icon: "🚒"
    },

    {
        id: "powerplant",
        name: "Power Plant",
        icon: "⚡"
    },

    {
        id: "park",
        name: "Park",
        icon: "🌳"
    },

    {
        id: "school",
        name: "School",
        icon: "🏫"
    },

    {
        id: "college",
        name: "College",
        icon: "🎓"
    },

    {
        id: "bus",
        name: "Bus Station",
        icon: "🚌"
    },

    {
        id: "railway",
        name: "Railway Station",
        icon: "🚉"
    },

    {
        id: "industrial",
        name: "Industrial Area",
        icon: "🏭"
    },

    {
        id: "weather",
        name: "Weather Station",
        icon: "🌤️"
    }

];


/* =========================================
   STATIC QUICK STATISTICS
========================================= */

const QUICK_STATISTICS = [

    {
        title: "Active Vehicles",
        value: "142",
        unit: "Transport",
        icon: "🚌"
    },

    {
        title: "Grid Load",
        value: "87%",
        unit: "Energy",
        icon: "⚡"
    },

    {
        title: "Available Beds",
        value: "32",
        unit: "Healthcare",
        icon: "🏥"
    },

    {
        title: "Students",
        value: "1,248",
        unit: "Education",
        icon: "🎓"
    },

    {
        title: "Response Units",
        value: "24",
        unit: "Emergency",
        icon: "🚨"
    },

    {
        title: "Water Supply",
        value: "92%",
        unit: "Daily Capacity",
        icon: "💧"
    },

    {
        title: "Active Facilities",
        value: "38",
        unit: "Industry",
        icon: "🏭"
    },

    {
        title: "Air Quality",
        value: "Good",
        unit: "Environment",
        icon: "🌿"
    }

];


/* =========================================
   STATE
========================================= */

let buildingData = [];

let alertsData = [];

let currentStatisticsPage = 0;

let statisticsTimer = null;

let weatherIndex = 0;


/*
   Four cards are shown at a time.
*/

const STATISTICS_PER_PAGE = 4;


/* =========================================
   DOM ELEMENTS
========================================= */

const serviceGrid =
    document.getElementById("serviceGrid");

const serviceCount =
    document.getElementById("serviceCount");

const activeServicesElement =
    document.getElementById("activeServices");

const cityStatusElement =
    document.getElementById("cityStatus");

const systemStatusElement =
    document.getElementById("systemStatus");

const lastUpdatedElement =
    document.getElementById("lastUpdated");

const activeAlertsElement =
    document.getElementById("activeAlerts");

const alertCountElement =
    document.getElementById("alertCount");

const alertsList =
    document.getElementById("alertsList");

const statisticsGrid =
    document.getElementById("statisticsGrid");

const carouselDots =
    document.getElementById("carouselDots");

const previousStatsButton =
    document.getElementById("previousStats");

const nextStatsButton =
    document.getElementById("nextStats");


/* =========================================
   INITIALIZATION
========================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        initializeDashboard();

    }
);


async function initializeDashboard() {

    renderStatistics();

    startStatisticsCarousel();

    await loadBuildingData();

    await loadAlerts();

    await updateOperationalCount();

    await updateDashboardWeather();

    updateLastUpdated();

    /*
       Keep the dashboard synchronized
       with the existing city system.
    */

    setInterval(
        () => {

            loadBuildingData();

            updateOperationalCount();

            updateLastUpdated();

        },
        5000
    );

    setInterval(
        updateDashboardWeather,
        60000
    );

    setInterval(
        loadAlerts,
        2000
    );

}


/* =========================================
   BUILDING DATA
========================================= */

async function loadBuildingData() {

    try {

        const response =
            await fetch(
                `${BUILDINGS_DATA_URL}?t=${Date.now()}`
            );

        if (!response.ok) {

            throw new Error(
                `Building data request failed: ${response.status}`
            );

        }

        const data =
            await response.json();

        /*
           Your project may store the buildings
           either directly as an array or inside
           a buildings property.
        */

        if (Array.isArray(data)) {

            buildingData = data;

        } else if (Array.isArray(data.buildings)) {

            buildingData = data.buildings;

        } else {

            buildingData = [];

        }

        updateServiceStatus();

    } catch (error) {

        console.error(
            "Could not load building data:",
            error
        );

        /*
           Keep the dashboard visible even if
           the data source temporarily fails.
        */

        if (!buildingData.length) {

            renderFallbackServices();

        }

    }

}


/* =========================================================
   LIVE WEATHER / AIR QUALITY
   Uses the same city data as building.js
========================================================= */

async function updateDashboardWeather() {
    try {
        const response = await fetch(
            `/api/weather?t=${Date.now()}`
        );

        if (!response.ok) {
            throw new Error(
                `Weather API request failed: ${response.status}`
            );
        }

        const data = await response.json();

        if (!data.ok) {
            throw new Error(
                data.message || "Unable to load weather data"
            );
        }

        const temperature =
            document.getElementById(
                "dashboardTemperature"
            );

        const aqi =
            document.getElementById(
                "dashboardAQI"
            );

        /*
         * TEMPERATURE CARD
         */
        if (
            temperature &&
            data.temperature_c !== null &&
            data.temperature_c !== undefined
        ) {
            temperature.textContent =
                `${Number(data.temperature_c).toFixed(1)} °C`;
        }

        /*
         * AQI CARD
         */
        if (
            aqi &&
            data.aqi !== null &&
            data.aqi !== undefined
        ) {
            aqi.textContent =
                `${Math.round(Number(data.aqi))} AQI`;
        }

        console.log(
            "Weather updated:",
            data.temperature_c,
            "°C | AQI:",
            data.aqi
        );

    } catch (error) {

        console.error(
            "Dashboard weather error:",
            error
        );
    }
}


/* =========================================
   FIND SERVICE DATA
========================================= */

function findService(service) {

    return buildingData.find(
        building => {

            const buildingId =
                String(
                    building.buildingId ||
                    building.id ||
                    ""
                )
                .trim()
                .toLowerCase();

            const category =
                String(
                    building.category ||
                    ""
                )
                .trim()
                .toLowerCase();

            const name =
                String(
                    building.name ||
                    ""
                )
                .trim()
                .toLowerCase();

            return (

                buildingId === service.id

                ||

                category === service.id

                ||

                name.includes(
                    service.name.toLowerCase()
                )

            );

        }
    );

}


/* =========================================
   SERVICE OPERATIONAL STATUS
========================================= */

function isBuildingOperational(
    building
) {

    if (!building) {

        return true;

    }

    const status =
        String(
            building.status ||
            building.operationalStatus ||
            building.condition ||
            ""
        )
        .trim()
        .toLowerCase();

    if (
        status === "offline" ||
        status === "down" ||
        status === "critical" ||
        status === "warning" ||
        status === "degraded" ||
        status === "maintenance"
    ) {

        return false;

    }

    return true;

}


/* =========================================
   UPDATE SERVICE STATUS
========================================= */

function updateServiceStatus() {

    if (!serviceGrid) {

        return;

    }

    serviceGrid.innerHTML = "";

    let operationalCount = 0;

    SERVICE_CONFIG.forEach(
        service => {

            const building =
                findService(service);

            const operational =
                isBuildingOperational(
                    building
                );

            if (operational) {

                operationalCount++;

            }

            const card =
                document.createElement(
                    "div"
                );

            card.className =
                "service-card";

            if (!operational) {

                card.classList.add(
                    "service-warning"
                );

            }

            card.innerHTML = `

                <div class="service-icon">
                    ${service.icon}
                </div>

                <div class="service-info">

                    <strong>
                        ${
                            building?.name ||
                            service.name
                        }
                    </strong>

                    <span>
                        ${
                            operational
                                ? "Operational"
                                : "Attention Required"
                        }
                    </span>

                </div>

                <div class="service-status-dot ${
                    operational
                        ? "online"
                        : "warning"
                }"></div>

            `;

            serviceGrid.appendChild(
                card
            );

        }
    );

    if (activeServicesElement) {

        activeServicesElement.textContent =
            operationalCount;

    }

    if (serviceCount) {

        serviceCount.textContent =
            `${operationalCount} / ${SERVICE_CONFIG.length} Operational`;

    }

    if (cityStatusElement) {

        cityStatusElement.textContent =
            operationalCount ===
            SERVICE_CONFIG.length

                ? "Operational"

                : "Attention Required";

    }

}


/* =========================================
   FALLBACK SERVICE STATUS
========================================= */

function renderFallbackServices() {

    if (!serviceGrid) {

        return;

    }

    serviceGrid.innerHTML = "";

    SERVICE_CONFIG.forEach(
        service => {

            const card =
                document.createElement(
                    "div"
                );

            card.className =
                "service-card";

            card.innerHTML = `

                <div class="service-icon">
                    ${service.icon}
                </div>

                <div class="service-info">

                    <strong>
                        ${service.name}
                    </strong>

                    <span>
                        Operational
                    </span>

                </div>

                <div class="service-status-dot online"></div>

            `;

            serviceGrid.appendChild(
                card
            );

        }
    );

    if (activeServicesElement) {

        activeServicesElement.textContent =
            SERVICE_CONFIG.length;

    }

    if (serviceCount) {

        serviceCount.textContent =
            `${SERVICE_CONFIG.length} / ${SERVICE_CONFIG.length} Operational`;

    }

    if (cityStatusElement) {

        cityStatusElement.textContent =
            "Operational";

    }

}


/* =========================================
   CONTINUE WITH PART 2
========================================= */

/* =========================================
   OPERATIONAL SERVICE COUNT
   Syncs 11/11, 10/11, etc. with the main
   city webpage.
========================================= */

async function updateOperationalCount() {

    const totalServices = 11;

    const affectedServices = new Set();


    try {

        const response = await fetch(
            `${ALERTS_API_URL}?t=${Date.now()}`,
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
            data.alerts || [];


        /*
         * These are the same alert types that
         * affect the operational service count
         * on the main city webpage.
         */

        const serviceAffectingTypes = [

            "Fire",

            "Power Failure",

            "Security Issue",

            "Medical Emergency",

            "Infrastructure Damage"

        ];


        /*
         * The 11 monitored services.
         */

        const buildingNames = [

            "hospital",

            "police station",

            "fire station",

            "power plant",

            "central park",

            "school",

            "college",

            "bus terminal",

            "railway station",

            "industrial area",

            "weather station"

        ];


        alerts.forEach(
            alert => {

                /*
                 * Only ACTIVE alerts affect
                 * the operational count.
                 */

                if (
                    String(
                        alert.status ||
                        "Active"
                    )
                    .trim()
                    .toLowerCase()
                    !== "active"
                ) {

                    return;

                }


                /*
                 * Ignore alerts that do not
                 * affect service operation.
                 */

                if (
                    !serviceAffectingTypes.includes(
                        alert.alert_type
                    )
                ) {

                    return;

                }


                if (!alert.location) {

                    return;

                }


                const location =
                    String(
                        alert.location || ""
                    )
                    .trim()
                    .toLowerCase();


                const serviceLocationMap = {

                    "hospital":
                        "hospital",

                    "nova nagar citycare hospital":
                        "hospital",

                    "novanagar citycare hospital":
                        "hospital",

                    "city hospital":
                        "hospital",


                    "police":
                        "police station",

                    "police station":
                        "police station",

                    "central police station":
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


                const serviceName =
                    serviceLocationMap[
                        location
                    ];


                if (serviceName) {

                    affectedServices.add(
                        serviceName
                    );

                }

            }
        );


        const operationalServices =
            Math.max(
                0,
                totalServices -
                affectedServices.size
            );


        const activeServicesElement =
            document.getElementById(
                "activeServices"
            );


        if (activeServicesElement) {

            activeServicesElement.textContent =
                operationalServices;

        }


        /*
         * Keep the service-count badge
         * synchronized too.
         */

        if (serviceCount) {

            serviceCount.textContent =
                `${operationalServices} / ${totalServices} Operational`;

        }


        /*
         * Update the overall city status
         * from the same operational count.
         */

        if (operationalServices === totalServices) {

            if (cityStatusElement) {

                cityStatusElement.textContent =
                    "Operational";

            }

        }

        else {

            if (cityStatusElement) {

                cityStatusElement.textContent =
                    "Attention Required";

            }

        }

    }

    catch (error) {

        console.error(
            "Operational service count error:",
            error
        );

    }

}


/* =========================================
   SERVICE STATUS
   Syncs individual cards with alerts.
========================================= */

async function updateServiceStatus() {

    if (!serviceGrid) {

        return;

    }


    /*
     * Baseline statuses from the main
     * city webpage.
     */

    const baseStatus = {

        hospital:
            "Operational",

        police:
            "Operational",

        fire:
            "Operational",

        powerplant:
            "Operational",

        park:
            "Operational",

        school:
            "Operational",

        college:
            "Operational",

        bus:
            "Operational",

        railway:
            "Operational",

        industrial:
            "Operational",

        weather:
            "Operational"

    };


    /*
     * Location names used by the main
     * city alert system.
     */

    const locationMap = {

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

        industrial:
            "industrial area",

        weather:
            "weather station"

    };


    /*
     * Start with normal status.
     */

    const serviceStatuses = {

        ...baseStatus

    };


    try {

        const response = await fetch(
            `${ALERTS_API_URL}?t=${Date.now()}`,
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
            data.alerts || [];


        /*
         * Same alert types used by city.js.
         */

        const serviceAffectingTypes = [

            "Fire",

            "Power Failure",

            "Security Issue",

            "Medical Emergency",

            "Infrastructure Damage"

        ];


        /*
         * Look at ACTIVE alerts only.
         */

        alerts.forEach(
            alert => {

                const alertStatus =
                    String(
                        alert.status ||
                        "Active"
                    )
                    .trim()
                    .toLowerCase();


                if (
                    alertStatus !== "active"
                ) {

                    return;

                }


                /*
                 * Ignore alerts that don't
                 * affect service status.
                 */

                if (
                    !serviceAffectingTypes.includes(
                        alert.alert_type
                    )
                ) {

                    return;

                }


                if (!alert.location) {

                    return;

                }


                const location =
                    String(
                        alert.location
                    )
                    .trim()
                    .toLowerCase();


                /*
                 * Find which dashboard service
                 * this alert belongs to.
                 */

                const serviceId =
                    Object.keys(
                        locationMap
                    )
                    .find(
                        id =>
                            locationMap[id] ===
                            location
                    );


                if (!serviceId) {

                    return;

                }


                /*
                 * Use the alert severity for
                 * the individual service.
                 */

                if (
                    String(
                        alert.severity
                    )
                    .toLowerCase()
                    .includes(
                        "critical"
                    )
                ) {

                    serviceStatuses[
                        serviceId
                    ] =
                        "Critical";

                }

                else {

                    serviceStatuses[
                        serviceId
                    ] =
                        "Warning";

                }

            }
        );

    }

    catch (error) {

        console.error(
            "Service status sync error:",
            error
        );

    }


    /*
     * Rebuild the service cards.
     */

    serviceGrid.innerHTML = "";


    SERVICE_CONFIG.forEach(
        service => {

            const status =
                normalizeServiceStatus(
                    serviceStatuses[
                        service.id
                    ] ||
                    "Unknown"
                );


            const serviceElement =
                createServiceElement(
                    service,
                    status
                );


            serviceGrid.appendChild(
                serviceElement
            );

        }
    );


    /*
     * DO NOT update activeServices here.
     *
     * updateOperationalCount()
     * remains the only function controlling
     * the 11/11 number.
     */

    if (serviceCount) {

        serviceCount.textContent =
            `${SERVICE_CONFIG.length} Services`;

    }

}


/* =========================================
   NORMALIZE SERVICE STATUS
========================================= */

function normalizeServiceStatus(
    status
) {

    const value =
        String(status)
        .trim()
        .toLowerCase();


    if (
        value.includes("critical") ||
        value.includes("offline") ||
        value.includes("down")
    ) {

        return "Critical";

    }


    if (
        value.includes("warning") ||
        value.includes("maintenance") ||
        value.includes("degraded")
    ) {

        return "Warning";

    }


    if (
        value.includes("operational") ||
        value.includes("active") ||
        value.includes("open") ||
        value.includes("normal")
    ) {

        return "Operational";

    }


    return "Unknown";

}


/* =========================================
   CREATE SERVICE ELEMENT
========================================= */

function createServiceElement(
    service,
    status
) {

    const element =
        document.createElement(
            "div"
        );


    const statusClass =
        status.toLowerCase();


    element.className =
        "service-item";


    element.innerHTML = `

        <div class="service-name">

            <div class="service-icon">
                ${service.icon}
            </div>

            <span>
                ${service.name}
            </span>

        </div>


        <div class="service-status status-${statusClass}">

            <span class="status-indicator"></span>

            <span class="status-text">
                ${status}
            </span>

        </div>

    `;


    return element;

}


/* =========================================
   FALLBACK SERVICES
========================================= */

function renderFallbackServices() {

    if (!serviceGrid) {

        return;

    }


    serviceGrid.innerHTML = "";


    SERVICE_CONFIG.forEach(
        service => {

            serviceGrid.appendChild(
                createServiceElement(
                    service,
                    "Unknown"
                )
            );

        }
    );

}


/* =========================================
   CITY STATUS
========================================= */

function updateCityStatus(
    operational,
    total
) {

    if (
        !cityStatusElement ||
        !systemStatusElement
    ) {

        return;

    }


    if (
        operational === total
    ) {

        cityStatusElement.textContent =
            "Operational";


        systemStatusElement.textContent =
            "ALL SYSTEMS NORMAL";


        setSystemStatusClass(
            "normal"
        );


        return;

    }


    /*
       Any critical service means
       the city has a critical condition.
    */

    const hasCritical =
        buildingData.some(
            building =>
                normalizeServiceStatus(
                    building.currentStatus ||
                    building.status ||
                    ""
                ) === "Critical"
        );


    if (hasCritical) {

        cityStatusElement.textContent =
            "Critical";


        systemStatusElement.textContent =
            "CRITICAL CONDITION";


        setSystemStatusClass(
            "critical"
        );


        return;

    }


    cityStatusElement.textContent =
        "Warning";


    systemStatusElement.textContent =
        "SYSTEMS NEED ATTENTION";


    setSystemStatusClass(
        "warning"
    );

}


/* =========================================
   SYSTEM STATUS DOT
========================================= */

function setSystemStatusClass(
    status
) {

    const dot =
        document.querySelector(
            ".status-dot"
        );


    if (!dot) {

        return;

    }


    dot.style.background =
        "";

    dot.style.boxShadow =
        "";


    if (
        status === "critical"
    ) {

        dot.style.background =
            "#f26d78";

        dot.style.boxShadow =
            "0 0 9px rgba(242,109,120,.7)";

    }

    else if (
        status === "warning"
    ) {

        dot.style.background =
            "#f4c95d";

        dot.style.boxShadow =
            "0 0 9px rgba(244,201,93,.7)";

    }

    else {

        dot.style.background =
            "#54d68b";

        dot.style.boxShadow =
            "0 0 9px rgba(84,214,139,.7)";

    }

}

/* =========================================
   ALERT SYSTEM
========================================= */

async function loadAlerts() {

    try {

        const response =
            await fetch(
                `${ALERTS_API_URL}?t=${Date.now()}`,
                {
                    cache: "no-store"
                }
            );


        if (!response.ok) {

            throw new Error(
                `Alert request failed: ${response.status}`
            );

        }


        const data =
            await response.json();


        /*
           Support common response formats.
        */

        if (Array.isArray(data)) {

            alertsData = data;

        }

        else if (
            Array.isArray(data.alerts)
        ) {

            alertsData =
                data.alerts;

        }

        else {

            alertsData = [];

        }


        updateAlerts();

    }

    catch (error) {

        console.error(
            "Could not load alerts:",
            error
        );

        /*
           Don't destroy existing alerts
           if the server temporarily fails.
        */

    }

}


/* =========================================
   UPDATE ALERTS
========================================= */

function updateAlerts() {

    const activeAlerts =
        alertsData.filter(
            alert =>
                normalizeAlertStatus(
                    alert
                ) === "active"
        );


    /*
       Show both active and resolved alerts.

       Only the newest 5 are displayed.
    */

    const recentAlerts =
        [...alertsData]
            .sort(
                compareAlertDates
            )
            .slice(
                0,
                5
            );


    /*
       Active alert number.
    */

    if (activeAlertsElement) {

        activeAlertsElement.textContent =
            activeAlerts.length;

    }


    /*
       Alert badge.
    */

    if (alertCountElement) {

        alertCountElement.textContent =
            `${activeAlerts.length} Active`;

    }


    renderAlerts(
        recentAlerts
    );

}


/* =========================================
   NORMALIZE ALERT STATUS
========================================= */

function normalizeAlertStatus(
    alert
) {

    const status =
        String(
            alert.status ||
            alert.state ||
            ""
        )
        .trim()
        .toLowerCase();


    if (
        status === "resolved" ||
        status === "closed" ||
        status === "inactive"
    ) {

        return "resolved";

    }


    return "active";

}


/* =========================================
   ALERT DATE COMPARISON
========================================= */

function compareAlertDates(
    a,
    b
) {

    const dateA =
        new Date(
            a.createdAt ||
            a.created_at ||
            a.timestamp ||
            a.time ||
            a.date ||
            0
        ).getTime();


    const dateB =
        new Date(
            b.createdAt ||
            b.created_at ||
            b.timestamp ||
            b.time ||
            b.date ||
            0
        ).getTime();


    return dateB - dateA;

}


/* =========================================
   RENDER RECENT ALERTS
========================================= */

function renderAlerts(
    alerts
) {

    if (!alertsList) {

        return;

    }


    /*
       No alerts.
    */

    if (!alerts.length) {

        alertsList.innerHTML = `

            <div class="empty-alerts">

                <div class="empty-icon">
                    ✓
                </div>

                <strong>
                    No alerts recorded
                </strong>

                <span>
                    All monitored services are operating normally.
                </span>

            </div>

        `;

        return;

    }


    /*
       Clear previous alerts.
    */

    alertsList.innerHTML = "";


    alerts.forEach(
        alert => {

            const status =
                normalizeAlertStatus(
                    alert
                );


            const severity =
                String(
                    alert.severity ||
                    alert.priority ||
                    "warning"
                )
                .toLowerCase();


            /*
               Location / building name.
            */

            const location =
                alert.location ||
                alert.building ||
                alert.service ||
                alert.buildingName ||
                "City Service";


            /*
               Alert description.

               Your backend uses "description",
               so this is checked first.
            */

            const description =
                alert.description ||
                alert.message ||
                alert.incident ||
                alert.type ||
                alert.alert_type ||
                "City alert";


            const alertElement =
                document.createElement(
                    "div"
                );


            /*
               Default alert style.
            */

            let alertClass =
                "alert-active";


            /*
               Resolved alert.
            */

            if (
                status === "resolved"
            ) {

                alertClass =
                    "alert-resolved";

            }


            /*
               Critical / high alert.
            */

            else if (
                severity.includes(
                    "critical"
                ) ||
                severity.includes(
                    "high"
                )
            ) {

                alertClass =
                    "alert-critical";

            }


            alertElement.className =
                `alert-item ${alertClass}`;


            alertElement.innerHTML = `

                <span class="alert-severity"></span>


                <div class="alert-content">

                    <div class="alert-title">
                        ${escapeHTML(
                            location
                        )}
                    </div>


                    <div class="alert-description">
                        ${escapeHTML(
                            description
                        )}
                    </div>

                </div>


                <div class="alert-meta">

                    <span class="alert-state">

                        ${
                            status === "resolved"
                                ? "RESOLVED"
                                : "ACTIVE"
                        }

                    </span>


                    <span class="alert-time">

                        ${formatAlertTime(
                            alert
                        )}

                    </span>

                </div>

            `;


            alertsList.appendChild(
                alertElement
            );

        }
    );

}


/* =========================================
   ALERT TIME
========================================= */

function formatAlertTime(
    alert
) {

    const rawDate =
        alert.createdAt ||
        alert.created_at ||
        alert.timestamp ||
        alert.time ||
        alert.date;


    if (!rawDate) {

        return "";

    }


    const date =
        new Date(
            rawDate
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "";

    }


    const now =
        new Date();


    const difference =
        Math.floor(
            (
                now - date
            ) / 1000
        );


    /*
       Less than one minute.
    */

    if (
        difference < 60
    ) {

        return "Just now";

    }


    const minutes =
        Math.floor(
            difference / 60
        );


    /*
       Less than one hour.
    */

    if (
        minutes < 60
    ) {

        return `${minutes} min ago`;

    }


    const hours =
        Math.floor(
            minutes / 60
        );


    /*
       Less than one day.
    */

    if (
        hours < 24
    ) {

        return `${hours} hr ago`;

    }


    const days =
        Math.floor(
            hours / 24
        );


    return (
        `${days} day${
            days === 1
                ? ""
                : "s"
        } ago`
    );

}


/* =========================================
   ESCAPE HTML
========================================= */

function escapeHTML(
    value
) {

    return String(
        value ?? ""
    )

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}


/* =========================================
   END OF ALERT SYSTEM
========================================= */

/* =========================================
   QUICK STATISTICS
========================================= */

function renderStatistics() {

    if (!statisticsGrid) {

        return;

    }


    statisticsGrid.innerHTML = "";


    /*
       Show 4 statistics at a time.
    */

    const start =
        currentStatisticsPage *
        STATISTICS_PER_PAGE;


    const visibleStatistics =
        QUICK_STATISTICS.slice(
            start,
            start + STATISTICS_PER_PAGE
        );


    /*
       If we reached the end, start again
       from the beginning.
    */

    if (!visibleStatistics.length) {

        currentStatisticsPage = 0;

        return renderStatistics();

    }


    visibleStatistics.forEach(
        statistic => {

            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "stat-card";


            card.innerHTML = `

                <div class="stat-icon">

                    ${statistic.icon}

                </div>


                <div class="stat-content">

                    <div class="stat-title">

                        ${escapeHTML(
                            statistic.title
                        )}

                    </div>


                    <div class="stat-value">

                        ${escapeHTML(
                            statistic.value
                        )}

                    </div>


                    <div class="stat-unit">

                        ${escapeHTML(
                            statistic.unit
                        )}

                    </div>

                </div>

            `;


            statisticsGrid.appendChild(
                card
            );

        }
    );


    renderStatisticsDots();

}


/* =========================================
   STATISTICS DOTS
========================================= */

function renderStatisticsDots() {

    if (!carouselDots) {

        return;

    }


    carouselDots.innerHTML = "";


    const totalPages =
        Math.ceil(
            QUICK_STATISTICS.length /
            STATISTICS_PER_PAGE
        );


    for (
        let index = 0;
        index < totalPages;
        index++
    ) {

        const dot =
            document.createElement(
                "button"
            );


        dot.type =
            "button";


        dot.className =
            "carousel-dot";


        if (
            index ===
            currentStatisticsPage
        ) {

            dot.classList.add(
                "active"
            );

        }


        dot.setAttribute(
            "aria-label",
            `Statistics page ${index + 1}`
        );


        dot.addEventListener(
            "click",
            () => {

                currentStatisticsPage =
                    index;


                renderStatistics();

            }
        );


        carouselDots.appendChild(
            dot
        );

    }

}


/* =========================================
   NEXT STATISTICS PAGE
========================================= */

function nextStatistics() {

    const totalPages =
        Math.ceil(
            QUICK_STATISTICS.length /
            STATISTICS_PER_PAGE
        );


    currentStatisticsPage =
        (
            currentStatisticsPage + 1
        )
        %
        totalPages;


    renderStatistics();

}


/* =========================================
   PREVIOUS STATISTICS PAGE
========================================= */

function previousStatistics() {

    const totalPages =
        Math.ceil(
            QUICK_STATISTICS.length /
            STATISTICS_PER_PAGE
        );


    currentStatisticsPage =
        (
            currentStatisticsPage -
            1 +
            totalPages
        )
        %
        totalPages;


    renderStatistics();

}


/* =========================================
   CAROUSEL BUTTONS
========================================= */

if (previousStatsButton) {

    previousStatsButton.addEventListener(
        "click",
        () => {

            previousStatistics();

        }
    );

}


if (nextStatsButton) {

    nextStatsButton.addEventListener(
        "click",
        () => {

            nextStatistics();

        }
    );

}


/* =========================================
   AUTOMATIC STATISTICS CAROUSEL
========================================= */

function startStatisticsCarousel() {

    if (statisticsTimer) {

        clearInterval(
            statisticsTimer
        );

    }


    /*
       Change statistics page every 6 seconds.
    */

    statisticsTimer =
        setInterval(
            () => {

                nextStatistics();

            },
            6000
        );

}


/* =========================================
   UPDATE QUICK STATISTICS FROM LIVE DATA
========================================= */

function updateQuickStatistics() {

    /*
       Keep Active Alerts synchronized
       with the real alert API.
    */

    const activeAlerts =
        alertsData.filter(
            alert =>
                normalizeAlertStatus(
                    alert
                ) === "active"
        ).length;


    /*
       Find the Active Alerts statistic.
    */

    const alertStatistic =
        QUICK_STATISTICS.find(
            statistic =>
                statistic.title ===
                "Active Alerts"
        );


    if (alertStatistic) {

        alertStatistic.value =
            String(
                activeAlerts
            );

    }


    /*
       Find the Air Quality statistic
       from the same weather data used
       by the dashboard weather card.
    */

    const weatherBuilding =
        buildingData.find(
            building => {

                const buildingId =
                    String(
                        building.buildingId ||
                        ""
                    )
                    .trim()
                    .toLowerCase();


                const category =
                    String(
                        building.category ||
                        ""
                    )
                    .trim()
                    .toLowerCase();


                return (
                    buildingId === "weather" ||
                    category === "weather"
                );

            }
        );


    if (
        weatherBuilding &&
        Array.isArray(
            weatherBuilding.history
        ) &&
        weatherBuilding.history.length
    ) {

        const latest =
            weatherBuilding.history[
                weatherBuilding.history.length - 1
            ];


        const attributes =
            latest.attributes || {};


        const aqi =
            attributes.airQualityIndex;


        const aqiStatistic =
            QUICK_STATISTICS.find(
                statistic =>
                    statistic.title ===
                    "Air Quality"
            );


        if (
            aqiStatistic &&
            aqi !== undefined &&
            aqi !== null
        ) {

            aqiStatistic.value =
                String(
                    Math.round(
                        Number(aqi)
                    )
                );


            aqiStatistic.unit =
                "AQI";

        }

    }


    /*
       Re-render only if the statistics
       section exists.
    */

    if (statisticsGrid) {

        renderStatistics();

    }

}


/* =========================================
   LAST UPDATED
========================================= */

function updateLastUpdated() {

    if (!lastUpdatedElement) {

        return;

    }


    const now =
        new Date();


    lastUpdatedElement.textContent =
        `Updated ${now.toLocaleTimeString()}`;

}


/* =========================================
   INITIAL RENDER
========================================= */

renderStatistics();

startStatisticsCarousel();


/* =========================================
   FINAL DASHBOARD START
========================================= */

initializeDashboard();