// ============================================================================
// EMAIL SERVICE (EmailJS)
// Loads the EmailJS SDK from CDN (included via <script> in each HTML page)
// and sends two emails on checkout: one to the customer, one to the business.
// If EmailJS fails, the caller must still treat the order as successfully
// placed — email is a courtesy notification, not the source of truth.
// ============================================================================
import { emailjsConfig, appConfig } from "../firebase/firebase-config.js";

let initialized = false;

function ensureInit() {
  if (initialized) return;
  if (typeof emailjs === "undefined") {
    console.warn("EmailJS SDK not loaded - include the CDN script tag on this page.");
    return;
  }
  emailjs.init({ publicKey: emailjsConfig.PUBLIC_KEY });
  initialized = true;
}

/**
 * Sends both the customer confirmation and business notification emails.
 * Never throws - resolves with a { customerSent, businessSent } summary so
 * checkout flow can proceed regardless of email delivery outcome.
 */
export async function sendOrderEmails({ order, customer, items, total, businessEmail }) {
  ensureInit();
  const result = { customerSent: false, businessSent: false };
  if (typeof emailjs === "undefined") return result;

  const itemsSummary = items.map((i) => `${i.name} (SKU ${i.sku || "-"}) x${i.qty}`).join("\n");

  const commonParams = {
    order_number: order.orderNumber,
    customer_name: customer.name,
    customer_company: customer.company || "-",
    customer_phone: customer.phone,
    customer_email: customer.email,
    order_total: total,
    order_items: itemsSummary,
    company_name: appConfig.companyName
  };

  try {
    await emailjs.send(emailjsConfig.SERVICE_ID, emailjsConfig.CUSTOMER_TEMPLATE_ID, {
      ...commonParams,
      to_email: customer.email
    });
    result.customerSent = true;
  } catch (e) {
    console.warn("Customer confirmation email failed", e);
  }

  try {
    await emailjs.send(emailjsConfig.SERVICE_ID, emailjsConfig.BUSINESS_TEMPLATE_ID, {
      ...commonParams,
      to_email: businessEmail || appConfig.fallbackBusinessEmail
    });
    result.businessSent = true;
  } catch (e) {
    console.warn("Business notification email failed", e);
  }

  return result;
}
