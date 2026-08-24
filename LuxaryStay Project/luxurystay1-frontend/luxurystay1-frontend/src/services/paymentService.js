import api from "./api";

export async function getRazorpayStatus() {
  try {
    const { data } = await api.get("/payments/razorpay/status");
    return data.configured;
  } catch {
    return false;
  }
}

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Couldn't load Razorpay checkout script"));
    document.body.appendChild(script);
  });
}

// Real Razorpay Checkout flow: create order on the backend, open the
// Razorpay modal, verify the signature server-side once the user pays.
// Resolves { success, razorpayOrderId, razorpayPaymentId, razorpaySignature }
// or { success: false, message } if the user cancels/it fails.
export async function payWithRazorpay({ bookingId, amount, user }) {
  await loadRazorpayScript();

  const { data: order } = await api.post("/payments/razorpay/create-order", { bookingId, amount });

  if (!order.configured) {
    return { success: false, message: order.message || "Razorpay is not configured on the server yet." };
  }
  if (order.error) {
    return { success: false, message: order.message || "Couldn't create Razorpay order." };
  }

  return new Promise((resolve) => {
    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: "LuxuryStay",
      description: "Hotel booking payment",
      order_id: order.orderId,
      prefill: { name: user?.fullName, email: user?.email, contact: user?.phone },
      theme: { color: "#d4af37" },
      handler: async (response) => {
        try {
          const { data: verify } = await api.post("/payments/razorpay/verify", {
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          resolve({
            success: verify.valid,
            message: verify.message,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
        } catch (err) {
          resolve({ success: false, message: err.response?.data?.message || "Payment verification failed" });
        }
      },
      modal: {
        ondismiss: () => resolve({ success: false, message: "Payment cancelled" }),
      },
    });
    rzp.on("payment.failed", (resp) => {
      resolve({ success: false, message: resp.error?.description || "Payment failed" });
    });
    rzp.open();
  });
}

// Records the payment against the booking. Called after a successful
// Razorpay charge (razorpay fields populated) or, when Razorpay isn't
// configured yet, as a simulated test-mode charge so the flow stays fully
// demoable without live keys — cards ending in 0000 simulate a decline.
export async function recordPayment({ bookingId, amount, method, cardNumber, razorpay }) {
  const fails = !razorpay && cardNumber?.replace(/\s/g, "").endsWith("0000");

  const { data } = await api.post("/payments", {
    booking: { id: bookingId },
    amount,
    paymentMethod: razorpay ? "razorpay" : method,
    paymentStatus: fails ? "FAILED" : "SUCCESS",
    razorpayOrderId: razorpay?.razorpayOrderId,
    razorpayPaymentId: razorpay?.razorpayPaymentId,
    razorpaySignature: razorpay?.razorpaySignature,
  });

  if (fails) {
    return { success: false, transactionId: null, message: "Payment declined by bank (test mode)." };
  }
  return { success: true, transactionId: razorpay?.razorpayPaymentId || "TXN" + data.id, message: "Payment successful." };
}

// Backward-compatible name used by older callers/tests.
export const processPayment = recordPayment;

// ADMIN: every payment record across every user/booking.
export async function getAllPaymentsAdmin() {
  const { data } = await api.get("/payments");
  return data.map((p) => ({
    id: p.id,
    bookingId: p.booking?.id,
    hotelName: p.booking?.hotel?.hotelName || "Unknown Hotel",
    userName: p.booking?.user?.fullName || "Unknown User",
    userEmail: p.booking?.user?.email || "",
    amount: p.amount,
    paymentMethod: p.paymentMethod,
    paymentStatus: p.paymentStatus,
    razorpayPaymentId: p.razorpayPaymentId,
    refundStatus: p.refundStatus,
    paymentDate: p.paymentDate,
  }));
}
