/**
 * Compatibility entrypoint for the canonical public storage/API contract.
 *
 * The single source of truth lives inside the reference package so the mobile
 * implementation can import it without maintaining a second copy.
 */
export * from "./packages/nai-domain/src/public-contract.js";
