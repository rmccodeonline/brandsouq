# Marketplace: Web Dashboards (Showcase)

> **Showcase only:** these files are a sample for review. They are not the full source code of the platform.
>
> **للاستعراض فقط:** هذه الملفات نماذج للاطلاع، وليست الملفات الخام الكاملة للمنصة.

Front-end pages (HTML and JavaScript) of a **multi-store e-commerce marketplace**: one platform where many merchants run their own stores, employees fulfil orders, and an administration team supervises everything. The interface is right-to-left Arabic.

صفحات واجهة (HTML وJavaScript) لمنصة تجارة إلكترونية متعددة المتاجر: تاجر لكل متجر، وموظفون ينفذون الطلبات، وإدارة تشرف على كل شيء. الواجهة عربية من اليمين لليسار.

## What the platform does
| Role | Capabilities |
|---|---|
| **Administration** | Products and categories, orders, customers, payments and wallet, coupons, staff, push notifications, platform settings |
| **Merchants** | Store setup and visual store editor, product management, orders, chat with customers, performance dashboard |
| **Employees** | Available orders, task assignment, earnings, inventory, identity verification |
| **Customers** | Account, orders, addresses, wallet |

## Architecture (full system, not included here)
- **Backend:** serverless API on Cloudflare Workers with a D1 (SQL) database and R2 object storage
- **Authentication:** JWT sessions with role-based access (admin, merchant, employee, customer)
- **Clients:** these web dashboards plus three Flutter mobile apps (published separately)

## Contents
| Path | Description |
|---|---|
| `web/index.html` | Marketing home page with the store-editor preview |
| `web/admin/` | Administration pages |
| `web/merchant/` | Merchant portal |
| `web/employee/`, `web/employees/` | Employee portal and registration |
| `web/customer/` | Customer area |
| `web/js/` | Shared scripts: layout, sign-in, charts, icons, map picker |

## Scope
Stylesheets, the backend and the mobile apps are not included, so the pages do not run on their own. Addresses in the files are placeholders.

## Technologies
HTML5, CSS3, vanilla JavaScript, MapLibre GL (maps), Font Awesome icons.

## Author
Rami Mushtaq: [rmccode.online](https://rmccode.online)

## License
All rights reserved. See [LICENSE](LICENSE).
