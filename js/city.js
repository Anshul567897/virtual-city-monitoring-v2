/* =========================================================
   VIRTUAL CITY MONITORING PLATFORM
   CITY.JS
========================================================= */


/* =========================================================
   LIVE CLOCK
========================================================= */

function updateClock() {

    const now = new Date();

    let hours = now.getHours();
    let minutes = now.getMinutes();

    const ampm = hours >= 12 ? "PM" : "AM";

    hours = hours % 12;

    if (hours === 0) {
        hours = 12;
    }

    minutes = minutes < 10 ? "0" + minutes : minutes;

    document.getElementById("clock").textContent =
        `${hours}:${minutes} ${ampm}`;
}

updateClock();

setInterval(updateClock, 1000);


/* =========================================================
   LIVE CITY DATA
========================================================= */

let cityBuildings = [];


/* =========================================================
   LOAD LIVE JSON
========================================================= */

async function loadCityData() {

    try {

        /*
         * Load the live building data.
         * Make sure city-buildings-live.json is
         * in the same folder as city.html.
         */

        const response =
            await fetch("city-buildings-live.json");


        if (!response.ok) {

            throw new Error(
                "Unable to load city-buildings-live.json"
            );

        }


        cityBuildings = await response.json();


        console.log(
            "City live data loaded:",
            cityBuildings
        );


        updateCityStatus();


    }
    catch (error) {

        console.error(
            "City data error:",
            error
        );

    }

}

/* =========================================================
   LIVE CITY TEMPERATURE
   Updates every 1 minute
========================================================= */

async function updateCityTemperature() {

    const temperatureElement =
        document.getElementById("cityTemperature");

    const conditionElement =
        document.getElementById("cityWeatherCondition");

    const iconElement =
        document.getElementById("cityWeatherIcon");

    if (!temperatureElement) {
        console.error(
            "cityTemperature element not found"
        );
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


        /* =========================
           TEMPERATURE
        ========================= */

        if (
            data.temperature_c !== null &&
            data.temperature_c !== undefined
        ) {

            temperatureElement.textContent =
                `${Number(
                    data.temperature_c
                ).toFixed(1)} °C`;

        }


        /* =========================
           WEATHER CONDITION
        ========================= */

        if (
            conditionElement &&
            data.condition
        ) {

            conditionElement.textContent =
                data.condition;

        }


        /* =========================
           WEATHER ICON
        ========================= */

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


        console.log(
            "City weather updated:",
            data.temperature_c,
            "°C |",
            data.condition,
            "| is_day:",
            data.is_day
        );

    }

    catch (error) {

        console.error(
            "City weather error:",
            error
        );

    }
}

/*
 * Show temperature immediately.
 */

updateCityTemperature();


/*
 * Update temperature every 1 minute.
 */

setInterval(
    updateCityTemperature,
    60000
);

/* =========================================================
   UPDATE CITY STATUS OVERVIEW
========================================================= */

async function updateCityStatus() {

    const total = 11;

    let warning = 0;
    let critical = 0;

    /*
     * Buildings/services that are actually affected
     * by a critical infrastructure alert.
     *
     * Traffic-related alerts do NOT reduce
     * operational services.
     */
    const affectedServices = new Set();

    try {

        const response = await fetch(
    `/api/alerts?t=${Date.now()}`,
    {
        credentials: "include",
        cache: "no-store"
    }
);

        const data = await response.json();

        if (!response.ok || !data.ok) {
            throw new Error(
                data.message || "Unable to load alerts"
            );
        }


        const alerts = data.alerts || [];


        /* =========================================
           COUNT ACTIVE ALERTS
        ========================================= */
alerts.forEach(alert => {

    if (alert.severity === "Warning") {

        warning++;

    }

    else if (alert.severity === "Critical") {

        critical++;

    }


    const serviceAffectingTypes = [

        "Fire",
        "Power Failure",
        "Security Issue",
        "Medical Emergency",
        "Infrastructure Damage"

    ];


    if (
    serviceAffectingTypes.includes(
        alert.alert_type
    )
) {

    if (alert.location) {

        const location =
            String(
                alert.location
            )
            .trim()
            .toLowerCase();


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


        const serviceId =
            serviceLocationMap[location];


        if (serviceId) {

            affectedServices.add(
                serviceId
            );

        }

    }

}

});


    }
    catch (error) {

        console.error(
            "Status alert loading error:",
            error
        );

    }


    /*
     * Operational services are reduced ONLY by
     * unique service-affecting alerts.
     *
     * Traffic Jam / Road Block etc. therefore
     * do not reduce operational buildings.
     */
    const operational =
        Math.max(
            0,
            total - affectedServices.size
        );


    /* =========================================
       UPDATE DASHBOARD CARDS
    ========================================= */

    const operationalElement =
        document.getElementById(
            "operationalCount"
        );

    const warningElement =
        document.getElementById(
            "warningCount"
        );

    const criticalElement =
        document.getElementById(
            "criticalCount"
        );

    const totalElement =
        document.getElementById(
            "totalServices"
        );


    if (operationalElement) {

        operationalElement.textContent =
            operational;

    }


    if (warningElement) {

        warningElement.textContent =
            warning;

    }


    if (criticalElement) {

        criticalElement.textContent =
            critical;

    }


    if (totalElement) {

        totalElement.textContent =
            total;

    }

}
/* =========================================================
   START LIVE DATA
========================================================= */

loadCityData();


/*
 * Refresh city status every 5 seconds.
 *
 * This does NOT reload the whole page.
 */

setInterval(() => {

    loadCityData();
    updateCityStatus();

}, 5000);


/* =========================================================
   BUILDING DETAILS
========================================================= */

const buildingData = {

    hospital: {
        title: "🏥 City Hospital",
        status: "🟢 Operational",
        info: "Healthcare Services"
    },

    police: {
        title: "🚔 Police Station",
        status: "🟢 Operational",
        info: "Public Safety"
    },

    fire: {
        title: "🚒 Fire Station",
        status: "🟢 Operational",
        info: "Emergency Services"
    },

    powerplant: {
        title: "⚡ Power Plant",
        status: "🟢 Operational",
        info: "Power Distribution"
    },

    park: {
        title: "🌳 Central Park",
        status: "🟢 Open",
        info: "Recreation Area"
    },

    school: {
        title: "🏫 School",
        status: "🟢 Open",
        info: "Primary Education"
    },

    college: {
        title: "🎓 College",
        status: "🟢 Open",
        info: "Higher Education"
    },

    bus: {
        title: "🚌 Bus Terminal",
        status: "🟢 Operational",
        info: "Public Transport"
    },

    railway: {
        title: "🚉 Railway Station",
        status: "🟢 Operational",
        info: "Rail Transport"
    },

    industrial: {
        title: "🏭 Industrial Area",
        status: "🟡 Warning",
        info: "Manufacturing Zone"
    },

    weather: {
        title: "🌦 Weather Station",
        status: "🟢 Operational",
        info: "Weather Monitoring"
    }

};


/* =========================================================
   TOOLTIP
========================================================= */

const tooltip =
    document.getElementById("tooltip");

const title =
    document.getElementById("tip-title");

const status =
    document.getElementById("tip-status");

const info =
    document.getElementById("tip-info");


document
    .querySelectorAll(".hotspot")
    .forEach(hotspot => {


        hotspot.addEventListener(
            "mouseenter",
            () => {


                const building =
                    buildingData[
                        hotspot.dataset.building
                    ];


                /*
                 * Safety check.
                 */

                if (!building) {
                    return;
                }


                title.textContent =
                    building.title;

                status.textContent =
                    building.status;

                info.textContent =
                    building.info;


                tooltip.classList.add(
                    "show"
                );

            }
        );


        hotspot.addEventListener(
            "mouseleave",
            () => {

                tooltip.classList.remove(
                    "show"
                );

            }
        );


        hotspot.addEventListener(
            "mousemove",
            (e) => {

                tooltip.style.left =
                    (e.pageX + 20) + "px";

                tooltip.style.top =
                    (e.pageY - 20) + "px";

            }
        );

    });


/* =========================================================
   LOADING SCREEN
========================================================= */

window.addEventListener(
    "load",
    () => {


        const loader =
            document.getElementById(
                "loader"
            );


        setTimeout(
            () => {

                loader.classList.add(
                    "loader-hide"
                );

            },
            2500
        );

    }
);


/* =========================================================
   PAGE TRANSITION
========================================================= */

document
    .querySelectorAll("a")
    .forEach(link => {


        const href =
            link.getAttribute("href");


        if (!href) {
            return;
        }


        /*
         * Don't animate anchor links.
         */

        if (href.startsWith("#")) {
            return;
        }


        link.addEventListener(
            "click",
            function (e) {

                e.preventDefault();


                document.body.classList.add(
                    "fade-out"
                );


                setTimeout(
                    () => {

                        window.location.href =
                            this.href;

                    },
                    450
                );

            }
        );

    });

    /* =========================
   FIX BROWSER BACK BUTTON
========================= */

window.addEventListener("pageshow", () => {
    document.body.classList.remove("fade-out");
});

document.addEventListener("DOMContentLoaded", async function () {

    try {

        const response = await fetch("/api/me", {
            credentials: "include"
        });

        if (!response.ok) {
            console.log("User not authenticated");
            return;
        }

        const data = await response.json();

        console.log("Logged-in user:", data);

        const avatar = document.getElementById("userAvatar");

        if (!avatar) {
            console.log("userAvatar element not found");
            return;
        }

        if (!data.user || !data.user.full_name) {
            console.log("Full name not found");
            return;
        }

        const firstName =
            data.user.full_name.trim().split(/\s+/)[0];

        avatar.textContent =
            firstName.charAt(0).toUpperCase();

    } catch (error) {

        console.error("Avatar loading error:", error);

    }

});

/* =========================================================
   REPORT ALERT MODAL
========================================================= */

const addAlertBtn =
    document.getElementById("addAlertBtn");

const alertModal =
    document.getElementById("alertModal");

const closeAlertModal =
    document.getElementById("closeAlertModal");

const cancelAlert =
    document.getElementById("cancelAlert");

const alertForm =
    document.getElementById("alertForm");

const alertLocation =
    document.getElementById("alertLocation");

const alertDescription =
    document.getElementById("alertDescription");

const selectedAlertType =
    document.getElementById("selectedAlertType");

const incidentOptions =
    document.querySelectorAll(".incident-option");


let selectedIncident = null;
let selectedSeverity = null;


/* OPEN MODAL */

if (addAlertBtn) {

    addAlertBtn.addEventListener("click", () => {

        alertModal.classList.add("show");

        alertLocation.focus();

    });

}


/* CLOSE MODAL */

function closeAlertModalFunction() {

    alertModal.classList.remove("show");

    alertForm.reset();

    selectedIncident = null;

    selectedSeverity = null;

    selectedAlertType.textContent = "None";

    incidentOptions.forEach(option => {
        option.classList.remove("selected");
    });

}


if (closeAlertModal) {

    closeAlertModal.addEventListener(
        "click",
        closeAlertModalFunction
    );

}


if (cancelAlert) {

    cancelAlert.addEventListener(
        "click",
        closeAlertModalFunction
    );

}


/* CLOSE WHEN CLICKING OUTSIDE */

if (alertModal) {

    alertModal.addEventListener(
        "click",
        (event) => {

            if (event.target === alertModal) {

                closeAlertModalFunction();

            }

        }
    );

}


/* SELECT INCIDENT */

incidentOptions.forEach(option => {

    option.addEventListener("click", () => {

        incidentOptions.forEach(item => {
            item.classList.remove("selected");
        });

        option.classList.add("selected");

        selectedIncident =
            option.dataset.type;

        selectedSeverity =
            option.dataset.severity;

        selectedAlertType.textContent =
            `${selectedIncident} — ${selectedSeverity}`;

    });

});


/* SUBMIT ALERT */

if (alertForm) {

    alertForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();


            if (!selectedIncident) {

                showSystemNotification(
                "Please select an incident type.",
                "Missing Information"
            );
                return;

            }


            const location =
                alertLocation.value.trim();

            if (!location) {

                showSystemNotification(
                "Please enter the incident location.",
                "Missing Information"
            );
                alertLocation.focus();

                return;

            }


            const description =
                alertDescription.value.trim();


            const submitButton =
                document.getElementById(
                    "submitAlert"
                );


            submitButton.disabled = true;

            submitButton.textContent =
                "Reporting...";


            try {

                const response =
                    await fetch(
                        "/api/alerts",
                        {
                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            credentials: "include",

                            body: JSON.stringify({

                                location:
                                    location,

                                alertType:
                                    selectedIncident,

                                severity:
                                    selectedSeverity,

                                title:
                                    selectedIncident,

                                description:
                                    description

                            })
                        }
                    );


                const data =
                    await response.json();


                if (!response.ok || !data.ok) {

                    throw new Error(
                        data.message ||
                        "Unable to report alert."
                    );

                }


                showSystemNotification(
                "Alert reported successfully!",
                "Alert Reported"
            );

                closeAlertModalFunction();


            }
            catch (error) {

                console.error(
                    "Alert submission error:",
                    error
                );


                showSystemNotification(
                error.message ||
                "Unable to report alert.",
                "Alert Error"
            );
            }
            finally {

                submitButton.disabled = false;

                submitButton.textContent =
                    "Report Alert";

            }

        }
    );

}

/* =========================================================
   LOAD ACTIVE ALERT COUNT
========================================================= */

async function updateAlertCount() {

    const alertCount =
        document.getElementById("alertCount");

    if (!alertCount) {
        return;
    }

    try {

        const response =
            await fetch("/api/alerts", {
                credentials: "include"
            });

        if (!response.ok) {
            return;
        }

        const data =
            await response.json();

        if (!data.ok || !Array.isArray(data.alerts)) {
            return;
        }

        alertCount.textContent =
            data.alerts.length;

    }
    catch (error) {

        console.error(
            "Alert count error:",
            error
        );

    }

}


/* Load immediately */

updateAlertCount();


/* Refresh every 5 seconds */

setInterval(
    updateAlertCount,
    5000
);

/* =========================================================
   LOAD ACTIVE ALERTS
========================================================= */

async function loadActiveAlerts() {

    const alertsList =
        document.getElementById("alertsList");

    if (!alertsList) {
        return;
    }

    try {

        const response =
            await fetch("/api/alerts", {
                credentials: "include"
            });

        if (!response.ok) {
            return;
        }

        const data =
            await response.json();

        if (!data.ok || !Array.isArray(data.alerts)) {
            return;
        }


        /* NO ACTIVE ALERTS */

        if (data.alerts.length === 0) {

            alertsList.innerHTML = `
                <div class="alerts-empty">

                    <span>✓</span>

                    <p>
                        No active alerts
                    </p>

                    <small>
                        All city systems are currently clear.
                    </small>

                </div>
            `;

            return;
        }


        /* CREATE ALERT CARDS */

        alertsList.innerHTML =
            data.alerts.map(alert => {

                const isCritical =
                    alert.severity === "Critical";

                const severityClass =
                    isCritical
                        ? "critical"
                        : "warning";

                const icon =
                    isCritical
                        ? "🚨"
                        : "⚠️";


                return `
                    <div
                        class="alert-card ${severityClass}"
                        data-alert-id="${alert.id}"
                    >

                        <div class="alert-card-icon">
                            ${icon}
                        </div>


                        <div class="alert-card-content">

                            <div class="alert-card-top">

                                <strong>
                                    ${alert.title}
                                </strong>

                                <span class="alert-severity">
                                    ${alert.severity}
                                </span>

                            </div>


                            <p>
                                ${alert.description || "No description provided."}
                            </p>


                            <div class="alert-card-meta">

                                <span>
                                    📍 ${alert.location}
                                </span>

                                <span>
                                    ${alert.alert_type}
                                </span>

                                <span>
                                    Reported by ${alert.reported_by}
                                </span>

                            </div>


                            <button
                                class="resolve-alert-btn"
                                data-alert-id="${alert.id}">

                                Resolve Alert

                            </button>

                        </div>

                    </div>
                `;

            }).join("");


        /* RESOLVE BUTTONS */

        document
            .querySelectorAll(".resolve-alert-btn")
            .forEach(button => {

                button.addEventListener(
                    "click",
                    () => resolveAlert(
                        button.dataset.alertId
                    )
                );

            });

    }
    catch (error) {

        console.error(
            "Active alerts error:",
            error
        );

    }

}


/* =========================================================
   RESOLVE ALERT
========================================================= */

async function resolveAlert(alertId) {

    try {

        const response =
            await fetch(
                `/api/alerts/${alertId}/resolve`,
                {
                    method: "POST",
                    credentials: "include"
                }
            );

        const data =
            await response.json();


        if (!response.ok || !data.ok) {

            showSystemNotification(
            data.message ||
            "Unable to resolve alert.",
            "Resolve Alert"
        );
            return false;
        }


        /* Refresh alerts */

        await loadActiveAlerts();

        await updateAlertCount();

        await loadAlertsPopup();

        await updateCityStatus();


        return true;

    }
    catch (error) {

        console.error(
            "Resolve alert error:",
            error
        );

        showSystemNotification(
        "Unable to connect to the server.",
        "Connection Error"
    );
        return false;
    }

}

/* LOAD ALERTS */

loadActiveAlerts();


/* REFRESH EVERY 5 SECONDS */

setInterval(
    loadActiveAlerts,
    5000
);

/* =========================================================
   SIDEBAR ALERTS POPUP
========================================================= */

const alertsNavLink =
    document.getElementById("alertsNavLink");

const alertsPopupOverlay =
    document.getElementById("alertsPopupOverlay");

const closeAlertsPopup =
    document.getElementById("closeAlertsPopup");


/* OPEN POPUP */

if (alertsNavLink && alertsPopupOverlay) {

    alertsNavLink.addEventListener("click", function(event) {

        event.preventDefault();

        alertsPopupOverlay.classList.add("show");

        loadAlertsPopup();

    });

}


/* CLOSE POPUP */

if (closeAlertsPopup) {

    closeAlertsPopup.addEventListener("click", function() {

        alertsPopupOverlay.classList.remove("show");

    });

}


/* CLOSE WHEN CLICKING OUTSIDE */

if (alertsPopupOverlay) {

    alertsPopupOverlay.addEventListener("click", function(event) {

        if (event.target === alertsPopupOverlay) {

            alertsPopupOverlay.classList.remove("show");

        }

    });

}


/* ESCAPE KEY */

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        if (alertsPopupOverlay) {

            alertsPopupOverlay.classList.remove("show");

        }

    }

});

/* =========================================================
   LOAD ALERTS INTO SIDEBAR POPUP
========================================================= */

async function loadAlertsPopup() {

    const alertsPopupList =
        document.getElementById("alertsPopupList");

    if (!alertsPopupList) {
        return;
    }

    try {

        const response = await fetch(
            "/api/alerts",
            {
                credentials: "include"
            }
        );

        const data = await response.json();

        if (!response.ok || !data.ok) {
            throw new Error(
                data.message || "Unable to load alerts."
            );
        }


        /* NO ACTIVE ALERTS */

        if (
            !data.alerts ||
            data.alerts.length === 0
        ) {

            alertsPopupList.innerHTML = `
                <div class="alerts-popup-empty">

                    <span>✓</span>

                    <strong>
                        No active alerts
                    </strong>

                    <small>
                        All city systems are clear.
                    </small>

                </div>
            `;

            return;
        }


        /* DISPLAY ALERTS */

        alertsPopupList.innerHTML =
            data.alerts.map(alert => {

                const isCritical =
                    alert.severity === "Critical";

                const severityClass =
                    isCritical
                        ? "critical"
                        : "warning";

                const icon =
                    isCritical
                        ? "🚨"
                        : "⚠️";


                const resolveButton =
                    alert.can_resolve
                        ? `
                            <button
                                class="popup-resolve-btn"
                                data-alert-id="${alert.id}">
                                Resolve Alert
                            </button>
                        `
                        : "";


                return `
                    <div
                        class="popup-alert-card ${severityClass}">

                        <div class="popup-alert-icon">
                            ${icon}
                        </div>

                        <div>

                            <div class="popup-alert-title">

                                <strong>
                                    ${alert.title}
                                </strong>

                                <span
                                    class="popup-alert-severity">
                                    ${alert.severity}
                                </span>

                            </div>


                            <p
                                class="popup-alert-description">
                                ${
                                    alert.description ||
                                    "No description provided."
                                }
                            </p>


                            <div
                                class="popup-alert-meta">

                                <span>
                                    📍 ${alert.location}
                                </span>

                                <span>
                                    ${alert.alert_type}
                                </span>

                                <span>
                                    Reported by
                                    ${alert.reported_by}
                                </span>

                            </div>


                            ${resolveButton}

                        </div>

                    </div>
                `;

            }).join("");


        /* RESOLVE BUTTONS */

        document
    .querySelectorAll(".popup-resolve-btn")
    .forEach(button => {

        button.addEventListener(
            "click",
            function() {

                openResolveConfirmation(
                    this.dataset.alertId
                );

            }
        );

    });
    }
    catch (error) {

        console.error(
            "Alerts popup error:",
            error
        );

        alertsPopupList.innerHTML = `
            <div class="alerts-popup-empty">

                <strong>
                    Unable to load alerts
                </strong>

                <small>
                    Please try again.
                </small>

            </div>
        `;

    }

}

function openResolveConfirmation(alertId) {

    /* =========================================
       CLOSE ACTIVE ALERTS SIDEBAR POPUP
    ========================================= */

    const alertsPopup =
        document.getElementById("alertsPopupOverlay");

    if (alertsPopup) {

    alertsPopup.classList.remove("active");
    alertsPopup.classList.remove("show");

}
    /* =========================================
       OPEN RESOLVE CONFIRMATION
    ========================================= */

    const overlay =
        document.getElementById(
            "resolveConfirmOverlay"
        );

    const confirmButton =
        document.getElementById(
            "confirmResolveAlert"
        );

    if (!overlay || !confirmButton) {
        return;
    }


    confirmButton.dataset.alertId =
        alertId;


    overlay.classList.add("active");

    overlay.style.display = "flex";
}

function closeResolveConfirmation() {

    const overlay =
        document.getElementById(
            "resolveConfirmOverlay"
        );

    if (!overlay) {
        return;
    }

    overlay.classList.remove("active");

    overlay.style.display = "none";

}


document.addEventListener(
    "DOMContentLoaded",
    () => {

        const confirmButton =
            document.getElementById(
                "confirmResolveAlert"
            );

        const cancelButton =
            document.getElementById(
                "cancelResolveAlert"
            );

        const closeButton =
            document.getElementById(
                "closeResolveConfirm"
            );


        /* CANCEL BUTTON */

        if (cancelButton) {

            cancelButton.addEventListener(
                "click",
                () => {

                    closeResolveConfirmation();

                }
            );

        }


        /* X BUTTON */

        if (closeButton) {

            closeButton.addEventListener(
                "click",
                () => {

                    closeResolveConfirmation();

                }
            );

        }


        /* RESOLVE BUTTON */

        if (confirmButton) {

            confirmButton.addEventListener(
                "click",
                async () => {

                    const alertId =
                        confirmButton.dataset.alertId;


                    if (!alertId) {

                        console.error(
                            "No alert ID found for resolve action."
                        );

                        return;

                    }


                    /* Close confirmation popup */

                    closeResolveConfirmation();


                    /* Resolve the alert */

                    const success =
                        await resolveAlert(
                            alertId
                        );


                    if (success) {

                        await loadAlertsPopup();

                        await updateCityStatus();

                    }

                }
            );

        }

    }
);

function showSystemNotification(
    message,
    title = "Notification"
) {

    const overlay =
        document.getElementById(
            "systemNotificationOverlay"
        );

    const titleElement =
        document.getElementById(
            "systemNotificationTitle"
        );

    const messageElement =
        document.getElementById(
            "systemNotificationMessage"
        );

    if (
        !overlay ||
        !titleElement ||
        !messageElement
    ) {
        return;
    }

    titleElement.textContent = title;

    messageElement.textContent = message;

    overlay.classList.add("active");
}


document.addEventListener(
    "DOMContentLoaded",
    () => {

        const overlay =
            document.getElementById(
                "systemNotificationOverlay"
            );

        const closeButton =
            document.getElementById(
                "systemNotificationClose"
            );

        const okButton =
            document.getElementById(
                "systemNotificationOk"
            );


        function closeNotification() {

            if (!overlay) {
                return;
            }

            overlay.classList.remove("active");

        }


        if (closeButton) {

            closeButton.addEventListener(
                "click",
                closeNotification
            );

        }


        if (okButton) {

            okButton.addEventListener(
                "click",
                closeNotification
            );

        }

    }
);

// /* =========================================
//    LIVE CITY TEMPERATURE
//    Updates every 1 minute
// ========================================= */

// async function updateCityTemperature() {

//     try {

//         const response = await fetch(
//             `city-buildings-live.json?t=${Date.now()}`,
//             {
//                 cache: "no-store"
//             }
//         );

//         if (!response.ok) {

//             throw new Error(
//                 "Unable to load city weather data"
//             );

//         }

//         const data =
//             await response.json();


//         const buildings =
//             Array.isArray(data)
//                 ? data
//                 : (
//                     Array.isArray(data.buildings)
//                         ? data.buildings
//                         : []
//                 );


//         const weatherBuilding =
//             buildings.find(
//                 building => {

//                     const category =
//                         String(
//                             building.category || ""
//                         )
//                         .trim()
//                         .toLowerCase();


//                     const buildingId =
//                         String(
//                             building.buildingId || ""
//                         )
//                         .trim()
//                         .toLowerCase();


//                     return (
//                         category === "weather" ||
//                         buildingId === "weather"
//                     );

//                 }
//             );


//         if (
//             !weatherBuilding ||
//             !Array.isArray(
//                 weatherBuilding.history
//             ) ||
//             !weatherBuilding.history.length
//         ) {

//             console.warn(
//                 "Weather building/history not found"
//             );

//             return;

//         }


//         /*
//          * Use the latest weather reading.
//          */

//         const latest =
//             weatherBuilding.history[
//                 weatherBuilding.history.length - 1
//             ];


//         const attributes =
//             latest.attributes || {};


//         const temperature =
//             attributes.temperatureC;


//         const temperatureElement =
//             document.getElementById(
//                 "cityTemperature"
//             );


//         if (
//             temperatureElement &&
//             temperature !== undefined &&
//             temperature !== null
//         ) {

//             temperatureElement.textContent =
//                 `${Number(
//                     temperature
//                 ).toFixed(1)}°C`;

//         }

//     }

//     catch (error) {

//         console.error(
//             "City temperature error:",
//             error
//         );

//     }

// }


// /* =========================================
//    INITIAL LOAD
// ========================================= */

// updateCityTemperature();


// /* =========================================
//    UPDATE EVERY 1 MINUTE
// ========================================= */

// setInterval(
//     updateCityTemperature,
//     60000
// );

/* =========================================================
   GENERATE REPORT
========================================================= */

const reportBtn =
    document.getElementById("reportBtn");

if (reportBtn) {

    reportBtn.addEventListener(
        "click",
        () => {

            window.location.href =
                "pages/analytics.html";

        }
    );

}