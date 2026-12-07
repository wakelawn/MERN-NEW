const greeting = document.querySelector("#greeting");
const greetingForm = document.querySelector("#greeting-form");
const nameInput = document.querySelector("#name");

greetingForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  greeting.textContent = name ? `Hello, ${name}` : "Hello";
});

for (const box of document.querySelectorAll(".colour-box")) {
  box.addEventListener("click", () => {
    box.classList.add("filled");
  });
}
