import { onRequestPost as handleContact } from "./contact.js";

// Use a separate Pages route; the generic live contact endpoint is handled by another Worker.
export async function onRequestPost(context) {
  const size = Number(context.request.headers.get("content-length") || 0);
  if (size > 10000) return Response.json({ok:false, message:"Enquiry is too long."}, {status:413});
  const body = await context.request.clone().json().catch(() => null);
  if (body?.formType !== "training_pathway") {
    return Response.json({ok:false, message:"Invalid enquiry type."}, {status:400});
  }
  return handleContact(context);
}
