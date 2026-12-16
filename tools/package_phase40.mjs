import process from "node:process";

process.env.PHASE_DELIVERY_LABEL ||= "Phase 4.0";
process.env.PHASE_DELIVERY_ID ||= "phase40";

await import("./package_phase34.mjs");
