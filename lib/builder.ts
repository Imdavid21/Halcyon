import { Attribution } from "ox/erc8021";

// Base Builder Code for Halcyon, from the Base Dashboard. Public by design.
export const BUILDER_CODE = "bc_if6h9e8v";

/** ERC-8021 suffix appended to the calldata of every transaction Halcyon sends, so Base can attribute it. */
export const DATA_SUFFIX = Attribution.toDataSuffix({ codes: [BUILDER_CODE] });
