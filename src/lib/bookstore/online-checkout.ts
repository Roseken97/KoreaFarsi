import { isPurchasable, priceFor, type Format, type Product } from "./types";

/** The existing payment API accepts one product ID, not shipping or format/quantity. */
export function canCheckoutDigitalLine(product: Product, line: { format: Format; quantity: number }) {
  return isPurchasable(product) && !product.is_sample && !product.is_preview && line.quantity === 1 && line.format === "pdf" &&
    ["course", "book", "podcast"].includes(product.category) &&
    (product.format.length === 0 || product.format.includes("pdf")) &&
    Number.isSafeInteger(Number(product.price)) && Number(product.price) > 0 &&
    Number(priceFor(product, "pdf")) === Number(product.price);
}
