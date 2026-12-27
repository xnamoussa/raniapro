# Architecture

- Preserve the imported static storefront in index.html; it is the active interface, while the legacy React pages are not mounted.
- Use the generated Cloud client through src/lib/papillonia-cloud.ts for storefront persistence and server-verified admin sessions; never infer privileges from browser storage.
- Keep the imported catalog shape in additive storefront_data columns on existing products and orders; legacy fields remain compatible.
- Create orders and change delivery statuses through narrowly scoped database functions; calculate prices, delivery and stock changes atomically on the server.
- Guest tracking requires a server-generated receipt token and never exposes a public order list.
- Keep shared calculation and access rules in storefront-rules.ts with focused Bun tests.
- Keep password recovery in the active static storefront through the Cloud client; require a verified recovery session before updating a password, so ordinary sign-in cannot authorize a reset.
- Guest carts and order receipts stay per browser; guests see only order references saved on their own device.
