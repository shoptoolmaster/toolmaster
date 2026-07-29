import { initPageShell } from "../components/page-shell.js";
import { getSettings } from "../services/settings-service.js";
import { toast } from "../utils/toast.js";
import { emailjsConfig, appConfig } from "../firebase/firebase-config.js";

initPageShell("contact.html");

let contactRecipient = appConfig.fallbackBusinessEmail;

getSettings().then((s) => {
  if (!s) return;
  if (s.phone) document.getElementById("contact-phone").textContent = s.phone;
  if (s.email) {
    document.getElementById("contact-email").textContent = s.email;
    contactRecipient = s.email;
  }
  if (s.address) document.getElementById("contact-address").textContent = s.address;
}).catch(() => {});

document.getElementById("contact-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = val("c-name"), email = val("c-email"), phone = val("c-phone"), message = val("c-message");
  if (!name || !email || !message) {
    toast.error("Please fill in your name, email and message");
    return;
  }
  const btn = document.getElementById("contact-submit");
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span> Sending...`;

  try {
    if (typeof emailjs !== "undefined" && !emailjsConfig.PUBLIC_KEY.startsWith("YOUR_") && !emailjsConfig.CONTACT_TEMPLATE_ID.startsWith("YOUR_")) {
      emailjs.init({ publicKey: emailjsConfig.PUBLIC_KEY });
      await emailjs.send(emailjsConfig.SERVICE_ID, emailjsConfig.CONTACT_TEMPLATE_ID, {
        name,
        time: new Date().toLocaleString(),
        email,
        phone: phone || "Not provided",
        message,
        subject: `New website message from ${name}`,
        to_email: contactRecipient,
        reply_to: email
      });
    }
    toast.success("Message sent — we'll get back to you shortly");
    e.target.reset();
  } catch (err) {
    console.warn(err);
    toast.error("Couldn't send right now. Please try again or use the contact details listed.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Send message";
  }
});

function val(id) { return document.getElementById(id).value.trim(); }
