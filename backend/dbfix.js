import dns from "node:dns";

// Configure Node.js DNS before Mongoose attempts MongoDB Atlas SRV lookups.
// Override with DNS_SERVERS=1.1.1.1,1.0.0.1 if your network blocks Google DNS.
const dnsServers = (process.env.DNS_SERVERS || "8.8.8.8,8.8.4.4")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);

if (dnsServers.length > 0) {
  dns.setServers(dnsServers);
  console.log(`[DNS] Resolver configured: ${dnsServers.join(", ")}`);
}
