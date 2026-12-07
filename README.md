# MERN Assignments

## Assignment 4: Laundry Services Web App

Open [index.html](./index.html) to explore services, add them to the cart, and request a pickup. No build step is required. Use a local web server or GitHub Pages to test live email delivery.

### EmailJS setup

1. Connect your mail service in the [EmailJS dashboard](https://dashboard.emailjs.com/).
2. Create a booking template addressed to **your own inbox**. Set Reply To to `{{customer_email}}` and include `{{customer_name}}`, `{{customer_email}}`, `{{customer_phone}}`, `{{order_items}}`, and `{{order_total}}` in the message.
3. For a customer confirmation, [link a second EmailJS template](https://www.emailjs.com/docs/user-guide/auto-reply/) addressed to `{{customer_email}}`. It can use the same fields; tell the customer you received their request and will contact them to arrange pickup.
4. Set `publicKey`, `serviceId`, and `bookingTemplateId` in [script.js](./script.js). Use the public key, not a private key. If your EmailJS account uses an origin allowlist, add the origin that serves the app.

For live newsletter signups, set `newsletterTemplateId` to a second owner-addressed template using `{{subscriber_name}}` and `{{subscriber_email}}`. This sends signups to your inbox so you can add them to your mailing list; without it, signups are stored only in the current browser. Set `supportEmail` and the profile links in `siteConfig` to use your real contact details. Without profile URLs, the icons share the site instead.

## Assignment 3: DOM Implementation

The previous page used DOM events to fill colour boxes and update a greeting. It is available in the repository’s commit history.

## Assignment 2: Laundry Services Hero Section

The previous page had a navigation bar, a laundry illustration, and a “Book a service today!” button that opened a demo dialog. It is available in the repository’s commit history.

## Assignment 1: Laundry Services Page

The previous version listed services and prices and included a demo booking form that checked required fields without sending bookings. It is available in the repository’s commit history.
