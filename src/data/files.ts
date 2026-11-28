/** Small files available to Python lessons at /data/… (written into Python's virtual disk). */
import { orders } from "./datasets";

export const ORDERS_CSV = ["order_id,city,product,amount", ...orders.map((o) => `${o.order_id},${o.city},${o.product},${o.amount}`)].join("\n") + "\n";
