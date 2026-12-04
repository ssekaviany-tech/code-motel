// Set this to the email address that should receive booking enquiries.
const HOTEL_EMAIL = "YOUR_EMAIL@example.com";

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
const bookingStatus = document.getElementById("bookingStatus");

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

if (bookingForm && bookingStatus && arrivalDate && departureDate) {
    bookingForm.addEventListener("submit", (event) => {
        event.preventDefault();

        if (departureDate.value && arrivalDate.value && departureDate.value <= arrivalDate.value) {
            departureDate.setCustomValidity("Check-out must be after check-in.");
            departureDate.reportValidity();
            return;
        }

        if (HOTEL_EMAIL === "YOUR_EMAIL@example.com") {
            bookingStatus.textContent = "Booking enquiries are not configured yet. Add the motel's email address in script.js to receive requests.";
            return;
        }

        const formData = new FormData(bookingForm);
        const subject = encodeURIComponent("Code Motel booking enquiry");
        const body = encodeURIComponent([
            `Name: ${formData.get("name")}`,
            `Email: ${formData.get("email")}`,
            `Check-in: ${formData.get("arrival")}`,
            `Check-out: ${formData.get("departure")}`,
            `Guests: ${formData.get("guests")}`,
            `Message: ${formData.get("message") || "None"}`
        ].join("\n"));

        bookingStatus.textContent = "Your email app should open with your enquiry. Please send the email to complete your request.";
        window.location.href = `mailto:${HOTEL_EMAIL}?subject=${subject}&body=${body}`;
    });
}
