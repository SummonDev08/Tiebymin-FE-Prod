import url from "@/lib/url";

export function secureUrl(endpoint: string): string {
  let fullUrl = endpoint.startsWith("http") ? endpoint : `${url}${endpoint}`;

  // Only force HTTPS in production if NOT localhost
  if (process.env.NODE_ENV === "production" &&
    fullUrl.startsWith("http://") &&
    !fullUrl.includes("localhost") &&
    !fullUrl.includes("127.0.0.1")) {
    fullUrl = fullUrl.replace("http://", "https://");
  }
  return fullUrl;
}

