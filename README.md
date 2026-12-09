# Arkentech Campaign Portal

Open `index.html` in a modern browser, or run `python3 -m http.server 8000` in this directory and visit `http://localhost:8000`. The prototype runs without a build step.

The four views cover the dashboard, campaign delivery, invoices and purchase orders. Use the account control in the sidebar to preview the administrator or one of four sample clients. Administrators can issue a purchase order with a client, campaign, quantity, unit rate and due date.

All records are examples. Newly created purchase orders are stored in the current browser. Account switching simulates the two views for UI review. A shared database and server-enforced authentication and authorization are needed before using real client records.
