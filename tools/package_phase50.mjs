import process from "node:process";

process.env.PHASE_DELIVERY_LABEL ||= "Phase 5.0 · learning productization candidate";
process.env.PHASE_DELIVERY_ID ||= "phase50";
process.env.PHASE_DELIVERY_OUTPUT_DIR ||= "/Users/mac/Desktop/Agent新手村-Phase5.0-候选版";

await import("./package_phase34.mjs");
