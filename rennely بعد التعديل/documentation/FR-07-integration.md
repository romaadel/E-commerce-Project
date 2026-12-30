FR-07 – Protect Related Records

1. Purpose

Protect products related to orders, carts, and wishlists when an admin deletes a product.

2. Orders Storage

The Orders module will use the following localStorage key:

"rennly_orders"

Each order must contain:

- "id"
- "status"
- "items"
- "total"

Each item inside an order must store a snapshot of the product data:

- "productId"
- "name"
- "price"
- "image"
- "quantity"

This ensures that completed order history keeps the original product information even if the product is deleted or updated later.

3. Order Status

Use the following status values:

- "pending"
- "completed"
- "cancelled"

4. Carts and Wishlists

The Orders/Cart implementation must provide:

- The localStorage key used for carts.
- The localStorage key used for wishlists.
- A consistent product reference using "productId".

This is required to remove a deleted product from all carts and wishlists.

5. Responsibilities

Products Module

- Check whether the product exists in a pending order before deletion.
- Block deletion if the product is found in a pending order.
- If deletion is allowed, remove the product from all carts and wishlists.
- Preserve original order items in completed orders.

Orders Module

- Store orders using the agreed structure.
- Preserve product snapshots inside order items.
- Use the agreed order status values.
- Share the final storage structure with the Products module.

6. Integration Agreement

Both modules must use the same localStorage keys and data structure to avoid conflicts during integration.