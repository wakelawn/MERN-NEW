const emailConfig = {
  publicKey: "",
  serviceId: "",
  bookingTemplateId: "",
  newsletterTemplateId: "",
};

const siteConfig = {
  supportEmail: "",
  profiles: { facebook: "", whatsapp: "", x: "" },
  publishedUrl: "https://wakelawn.github.io/MERN-NEW/",
};

const services = [
  { name: "Dry Cleaning", price: 200, icon: "👔" },
  { name: "Wash & Fold", price: 100, icon: "🧺" },
  { name: "Ironing", price: 30, icon: "👕" },
  { name: "Stain Removal", price: 500, icon: "🫧" },
  { name: "Leather & Suede Cleaning", price: 999, icon: "🧥" },
  { name: "Wedding Dress Cleaning", price: 2800, icon: "👗" },
];

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
const cart = new Set();
const serviceList = document.querySelector("#service-list");
const cartItems = document.querySelector("#cart-items");
const cartTotal = document.querySelector("#cart-total");
const bookingForm = document.querySelector("#booking-form");
const bookingMessage = document.querySelector("#booking-message");

function showMessage(element, message, state = "") {
  element.textContent = message;
  element.dataset.state = state;
}

function updateServiceButton(button, service, added) {
  const action = added ? "Remove Now" : "Add Items";
  button.textContent = added ? "Remove Now −" : "Add Items +";
  button.setAttribute("aria-label", `${action}: ${service.name}`);
  button.classList.toggle("is-added", added);
}

function renderCart() {
  cartItems.replaceChildren();

  if (cart.size === 0) {
    const cell = cartItems.insertRow().insertCell();
    cell.colSpan = 3;
    cell.className = "cart-empty";
    cell.textContent = "No items added yet.";
  }

  let total = 0;
  for (const service of cart) {
    const row = cartItems.insertRow();
    row.insertCell().textContent = row.sectionRowIndex + 1;
    row.insertCell().textContent = service.name;
    row.insertCell().textContent = currency.format(service.price);
    total += service.price;
  }
  cartTotal.textContent = currency.format(total);
}

for (const service of services) {
  const row = document.createElement("li");
  row.className = "service-row";
  row.innerHTML = `
    <span class="service-name">
      <span aria-hidden="true">${service.icon}</span>
      <span>${service.name}</span>
      <span class="service-price">${currency.format(service.price)}</span>
    </span>
    <button class="button item-action" type="button"></button>
  `;

  const button = row.querySelector("button");
  updateServiceButton(button, service, false);
  button.addEventListener("click", () => {
    if (cart.has(service)) {
      cart.delete(service);
    } else {
      cart.add(service);
    }

    updateServiceButton(button, service, cart.has(service));
    renderCart();
    showMessage(bookingMessage, "");
  });
  serviceList.append(row);
}

function sendEmail(templateId, details) {
  return window.emailjs.send(emailConfig.serviceId, templateId, details, {
    publicKey: emailConfig.publicKey,
  });
}

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!cart.size) {
    showMessage(
      bookingMessage,
      "Add at least one service before booking.",
      "error",
    );
    return;
  }

  const fields = new FormData(bookingForm);
  const name = fields.get("name").trim();
  const email = fields.get("email").trim();
  const phone = fields.get("phone").trim();
  const phoneDigits = phone.replace(/\D/g, "");

  if (
    !name ||
    !/^\+?[\d\s().-]+$/.test(phone) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15
  ) {
    showMessage(
      bookingMessage,
      "Enter your full name and a valid phone number.",
      "error",
    );
    return;
  }

  if (
    !emailConfig.publicKey ||
    !emailConfig.serviceId ||
    !emailConfig.bookingTemplateId
  ) {
    showMessage(
      bookingMessage,
      "Online booking is not configured yet. Your request was not sent.",
      "error",
    );
    return;
  }

  if (!window.emailjs) {
    showMessage(
      bookingMessage,
      "The booking service could not load. Please reload and try again.",
      "error",
    );
    return;
  }

  const details = {
    customer_name: name,
    customer_email: email,
    customer_phone: phone,
    order_items: [...cart]
      .map((service) => `${service.name} — ${currency.format(service.price)}`)
      .join("\n"),
    order_total: cartTotal.textContent,
  };
  const controls = document.querySelectorAll(
    "#booking-form input, #booking-form button, .item-action",
  );
  for (const control of controls) control.disabled = true;
  const submitButton = bookingForm.querySelector("button");
  submitButton.textContent = "Booking…";
  showMessage(bookingMessage, "");

  try {
    await sendEmail(emailConfig.bookingTemplateId, details);

    document.querySelector("#user-name").textContent = name;
    bookingForm.reset();
    cart.clear();
    serviceList.querySelectorAll("button").forEach((button, index) => {
      updateServiceButton(button, services[index], false);
    });
    renderCart();
    showMessage(
      bookingMessage,
      "Thank you For Booking the Service We will get back to you soon!",
      "success",
    );
  } catch {
    showMessage(
      bookingMessage,
      "We could not send your booking. Your cart is saved on this page; please try again.",
      "error",
    );
  } finally {
    for (const control of controls) control.disabled = false;
    submitButton.textContent = "Book Now";
  }
});

const newsletterForm = document.querySelector("#newsletter-form");
const newsletterMessage = document.querySelector("#newsletter-message");

newsletterForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const fields = new FormData(newsletterForm);
  const name = fields.get("name").trim();
  const email = fields.get("email").trim().toLowerCase();
  if (!name) {
    showMessage(newsletterMessage, "Enter your full name.", "error");
    return;
  }

  const button = newsletterForm.querySelector("button");
  button.disabled = true;

  try {
    if (emailConfig.newsletterTemplateId) {
      await sendEmail(emailConfig.newsletterTemplateId, {
        subscriber_name: name,
        subscriber_email: email,
      });
      showMessage(newsletterMessage, "Thanks for subscribing!", "success");
    } else {
      const subscribers = JSON.parse(
        localStorage.getItem("laundry-mart-subscribers") || "{}",
      );
      subscribers[email] = name;
      localStorage.setItem(
        "laundry-mart-subscribers",
        JSON.stringify(subscribers),
      );
      showMessage(
        newsletterMessage,
        "Saved on this device. Newsletter email delivery is not configured.",
        "success",
      );
    }
    newsletterForm.reset();
  } catch {
    showMessage(
      newsletterMessage,
      "We could not save your subscription. Please try again.",
      "error",
    );
  } finally {
    button.disabled = false;
  }
});

if (siteConfig.supportEmail) {
  const supportLink = document.querySelector("#support-email");
  supportLink.href = `mailto:${siteConfig.supportEmail}`;
  supportLink.textContent = siteConfig.supportEmail;
  supportLink.hidden = false;
}

const shareUrl = encodeURIComponent(siteConfig.publishedUrl);
const socialLinks = [
  {
    site: "facebook",
    name: "Facebook",
    share: `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`,
  },
  {
    site: "whatsapp",
    name: "WhatsApp",
    share: `https://wa.me/?text=${shareUrl}`,
  },
  { site: "x", name: "X", share: `https://x.com/intent/tweet?url=${shareUrl}` },
];
for (const { site, name, share } of socialLinks) {
  const link = document.querySelector(`#${site}-link`);
  const profile = siteConfig.profiles[site];
  link.href = profile || share;
  link.setAttribute(
    "aria-label",
    profile ? `Laundry Mart on ${name}` : `Share on ${name}`,
  );
}

if (Object.values(siteConfig.profiles).some(Boolean)) {
  document.querySelector("#social-title").textContent = "Find us online";
}

document
  .querySelector('a[href="#pickup-faq"]')
  .addEventListener("click", () => {
    document.querySelector("#pickup-faq").open = true;
  });
