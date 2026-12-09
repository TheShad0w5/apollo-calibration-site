# Checkout simplification — December 9, 2026

The checkout no longer asks customers to choose an engine/welcome-guide family or supply an ECU/ROM/device ID. Existing year/model/market information still determines eligible EJ/FA20 welcome guides. Unsupported or ambiguous setups retain existing review behavior. The backend permits omitted ROM details while accepting validated legacy submissions that still contain them. Other required setup and terms checks remain.

The order-management Sign out button becomes a normal text link with the same authenticated POST sign-out handler, including preventing the anchor's default navigation. Session termination remains available. The tuning queue's separate sign-out button, logout endpoint, session lifetime and authentication checks are unchanged.

Run `python checkout-simple-20261209-build.py <private-snapshot-directory>` against a current private Worker snapshot. The builder reads worker-production.js, modifies only the requested checkout and order-control presentation/validation, and writes candidate code and local test fixtures. Preserve every other module and binding and guard against concurrent production changes before deployment. Never commit private captures or customer data.

Six local checks passed: omitted-field validation, backward compatibility, other required fields and QR restrictions, automatic welcome-guide matching, actual checkout-script submission, and a functioning POST logout link with actual order-management markup. Live source and store.js readbacks matched, and standard AP, flex, base-map and AWD QR checkout variants returned 200 without either removed field. Desktop and 390-pixel mobile checkout layouts were inspected; no horizontal overflow. No test order, payment or email was created.
