import { apiRequest } from "./api";

const resourcePaths = {
  users: "/Users",
  theaters: "/theaters",
  screens: "/Screens",
  seats: "/Seats",
  shows: "/Shows",
  movies: "/Movies",
  bookings: "/Bookings",
  payments: "/Payments",
  admins: "/Admins",
  reviews: "/Reviews"
};

export function getResourcePath(resourceName) {
  const path = resourcePaths[resourceName];
  if (!path) {
    throw new Error(`Unknown resource: ${resourceName}`);
  }
  return path;
}

export function listResource(resourceName, params) {
  const path = getResourcePath(resourceName);
  if (!params) return apiRequest(path);
  const qs = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return apiRequest(`${path}?${qs}`);
}

export function getResource(resourceName, id) {
  return apiRequest(`${getResourcePath(resourceName)}/${id}`);
}

export function createResource(resourceName, payload) {
  return apiRequest(getResourcePath(resourceName), {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateResource(resourceName, id, payload) {
  return apiRequest(`${getResourcePath(resourceName)}/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });
}

export function deleteResource(resourceName, id) {
  return apiRequest(`${getResourcePath(resourceName)}/${id}`, {
    method: "DELETE"
  });
}
