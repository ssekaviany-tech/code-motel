const menuToggle = document.getElementById("menuToggle");
const siteNav = document.getElementById("siteNav");

if (menuToggle && siteNav) {
    menuToggle.addEventListener("click", () => {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
        menuToggle.setAttribute("aria-expanded", String(!isOpen));
        menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
        siteNav.classList.toggle("is-open", !isOpen);
    });

    siteNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open navigation");
            siteNav.classList.remove("is-open");
        });
    });
}

const currentYear = document.getElementById("currentYear");
if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}

const bookingForm = document.getElementById("bookingForm");
const arrivalDate = document.getElementById("arrivalDate");
const departureDate = document.getElementById("departureDate");

function toDateInputValue(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function updateDepartureMinimum() {
    if (!arrivalDate || !departureDate || !arrivalDate.value) return;

    const earliestDeparture = new Date(`${arrivalDate.value}T00:00:00`);
    earliestDeparture.setDate(earliestDeparture.getDate() + 1);
    departureDate.min = toDateInputValue(earliestDeparture);
}

if (arrivalDate && departureDate) {
    arrivalDate.min = toDateInputValue(new Date());
    arrivalDate.addEventListener("change", () => {
        departureDate.setCustomValidity("");
        updateDepartureMinimum();
    });
    departureDate.addEventListener("input", () => departureDate.setCustomValidity(""));
    updateDepartureMinimum();
}

if (bookingForm && arrivalDate && departureDate) {
    bookingForm.addEventListener("submit", (event) => {
        if (departureDate.value && arrivalDate.value && departureDate.value <= arrivalDate.value) {
            event.preventDefault();
            departureDate.setCustomValidity("Check-out must be after check-in.");
            departureDate.reportValidity();
        }
    });
}
