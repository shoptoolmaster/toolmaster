// ============================================================================
// ORDER SERVICE  ->  Firestore collection: "orders"
// Schema:
// {
//   orderNumber, status: "pending"|"contacted"|"approved"|"completed"|"cancelled",
//   customer: { name, company, phone, email },
//   shipping: { address, city, state, country, pincode },
//   notes, items: [{ id, name, sku, qty, price }], total,
//   createdAt, updatedAt
// }
// ============================================================================
import {
  db, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, orderBy, where, serverTimestamp, writeBatch
} from "../firebase/firebase-init.js";
import { generateOrderNumber } from "../utils/helpers.js";

const COL = "orders";

export async function createOrder({ customer, shipping, notes, items, total }) {
  const orderNumber = generateOrderNumber();
  const docRef = await addDoc(collection(db, COL), {
    orderNumber,
    status: "pending",
    customer,
    shipping,
    notes: notes || "",
    items,
    total,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return { id: docRef.id, orderNumber };
}

export async function getAllOrders() {
  const snap = await getDocs(query(collection(db, COL), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getOrderById(id) {
  const d = await getDoc(doc(db, COL, id));
  return d.exists() ? { id: d.id, ...d.data() } : null;
}

export async function updateOrderStatus(id, status) {
  return updateDoc(doc(db, COL, id), { status, updatedAt: serverTimestamp() });
}

export async function deleteOrder(id) {
  return deleteDoc(doc(db, COL, id));
}

export async function bulkUpdateStatus(ids, status) {
  const batch = writeBatch(db);
  ids.forEach((id) => batch.update(doc(db, COL, id), { status, updatedAt: serverTimestamp() }));
  return batch.commit();
}

export async function bulkDelete(ids) {
  const batch = writeBatch(db);
  ids.forEach((id) => batch.delete(doc(db, COL, id)));
  return batch.commit();
}

export function filterOrders(orders, { status, dateFrom, dateTo, search } = {}) {
  let list = [...orders];
  if (status) list = list.filter((o) => o.status === status);
  if (dateFrom) list = list.filter((o) => toDate(o.createdAt) >= dateFrom);
  if (dateTo) list = list.filter((o) => toDate(o.createdAt) <= dateTo);
  if (search) {
    const q = search.toLowerCase();
    list = list.filter((o) =>
      [o.orderNumber, o.customer?.name, o.customer?.company, o.customer?.phone, o.customer?.email]
        .filter(Boolean).join(" ").toLowerCase().includes(q)
    );
  }
  return list;
}

function toDate(ts) {
  return ts?.toDate ? ts.toDate() : new Date(ts || 0);
}
