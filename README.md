# Arkentech Campaign Portal

Open `index.html` in a modern browser or run `python3 -m http.server 8000` from this directory and visit `http://localhost:8000`. No build step is required.

Select any of the five visible module buttons at the top of every page to switch views. The active module is highlighted in red. Open the profile button at the top right for accounts in the selected module. In Admin, this menu also contains Users and Configuration. Select the dashboard totals to open campaign and billing records. When a module has multiple active profiles, select one to continue.

| Module | Features | Default billing tabs |
| --- | --- | --- |
| Admin | Manage users and configuration, update campaign status, issue purchase orders | Both |
| Client | Review campaigns and documents for the selected client only | Both |
| MIS Team | Review delivery by channel and export campaign totals to CSV | Neither |
| Client Success Manager | Review progress across clients and select a client to inspect campaigns | Both |
| Campaigns Manager | Filter campaigns by status and update status from campaign details | Neither |

In **Users**, add or edit demo profiles, assign modules, link a client, and deactivate profiles. The original administrator and the currently selected administrator keep their role and active status. In **Configuration**, change invoice and purchase order visibility independently for each non-admin module and set the default chart period. The chart covers the selected period. Campaign totals and the delivery export cover all sample deliveries.

This is a UI prototype. Use fictional information only. Profiles, settings, campaign status changes and purchase orders are saved locally to the current browser. The account switcher simulates roles, and anyone with the preview can switch to Admin. Real client use requires authentication, server-side authorization, and shared storage.
