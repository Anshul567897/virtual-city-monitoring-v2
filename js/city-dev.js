
const hotspots = document.querySelectorAll(".hotspot");

hotspots.forEach(box => {

    box.draggable = true;

    box.addEventListener("dragend", e => {

        const parent = document.querySelector(".city");

        const rect = parent.getBoundingClientRect();

        const left = ((e.pageX - rect.left - box.offsetWidth / 2) / rect.width) * 100;
        const top = ((e.pageY - rect.top - box.offsetHeight / 2) / rect.height) * 100;

        box.style.left = left + "%";
        box.style.top = top + "%";

        console.clear();

        console.log(box.classList[1]);

        console.log(
`left:${left.toFixed(2)}%;
top:${top.toFixed(2)}%;
width:${(box.offsetWidth / rect.width * 100).toFixed(2)}%;
height:${(box.offsetHeight / rect.height * 100).toFixed(2)}%;`
        );

    });

});


/* ============================= */
/* Live Clock */
/* ============================= */

function updateClock(){

    const now = new Date();

    let hours = now.getHours();
    let minutes = now.getMinutes();

    const ampm = hours >= 12 ? "PM" : "AM";

    hours = hours % 12;

    if(hours === 0){
        hours = 12;
    }

    if(minutes < 10){
        minutes = "0" + minutes;
    }

    document.getElementById("clock").textContent =
        `${hours}:${minutes} ${ampm}`;

}

updateClock();

setInterval(updateClock,1000)